import logging
from datetime import datetime, timedelta
from typing import Optional
from fastapi.concurrency import run_in_threadpool
from ..core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class AnomalyDetector:
    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    async def detect_anomalies(
        self,
        start_date: datetime,
        end_date: datetime,
        metric: str,
        dimension: Optional[str] = None,
        store_id: Optional[list[int]] = None,
        channel_id: Optional[list[int]] = None,
        sub_brand_id: Optional[list[int]] = None
    ) -> dict:
        period_days = (end_date - start_date).days
        comparison_start = start_date - timedelta(days=period_days)
        comparison_end = start_date

        current_data = await self._get_metric_data(
            start_date, end_date, metric, dimension,
            store_id, channel_id, sub_brand_id
        )

        comparison_data = await self._get_metric_data(
            comparison_start, comparison_end, metric, dimension,
            store_id, channel_id, sub_brand_id
        )

        anomalies = []
        
        if dimension:
            anomalies.extend(self._detect_dimension_anomalies(
                current_data, comparison_data, metric, dimension
            ))
        else:
            anomalies.extend(self._detect_aggregate_anomalies(
                current_data, comparison_data, metric
            ))

        anomalies.extend(self._detect_outliers(current_data, metric))

        def get_severity_value(anomaly):
            severity = anomaly["severity"]
            if severity == "high":
                return 0
            elif severity == "medium":
                return 1
            else:
                return 2
        
        def get_deviation_value(anomaly):
            return abs(anomaly["deviation_percentage"])
        
        def sort_key(anomaly):
            severity_value = get_severity_value(anomaly)
            deviation_value = get_deviation_value(anomaly)
            return (severity_value, deviation_value)
        
        anomalies.sort(key=sort_key)

        return {
            "anomalies": anomalies,
            "total_anomalies": len(anomalies),
            "period": {
                "start": start_date.isoformat(),
                "end": end_date.isoformat(),
                "comparison_start": comparison_start.isoformat(),
                "comparison_end": comparison_end.isoformat()
            },
            "summary": {
                "high_severity": self._count_anomalies_by_severity(anomalies, "high"),
                "medium_severity": self._count_anomalies_by_severity(anomalies, "medium"),
                "low_severity": self._count_anomalies_by_severity(anomalies, "low")
            }
        }

    async def _get_metric_data(
        self,
        start_date: datetime,
        end_date: datetime,
        metric: str,
        dimension: Optional[str],
        store_id: Optional[list[int]],
        channel_id: Optional[list[int]],
        sub_brand_id: Optional[list[int]]
    ) -> list[dict]:
        metric_sql = ""
        
        if metric == "faturamento_total":
            metric_sql = "SUM(mv.faturamento_total)"
        elif metric == "total_de_vendas":
            metric_sql = "SUM(mv.total_de_vendas)"
        elif metric == "ticket_medio":
            metric_sql = "SUM(mv.faturamento_total) / NULLIF(SUM(mv.total_de_vendas), 0)"
        else:
            return []

        sql = f"""
            SELECT 
                {metric_sql} AS value
        """
        
        if dimension == "loja":
            sql += ", s.name AS dimension_value"
        elif dimension == "canal":
            sql += ", c.name AS dimension_value"
        elif dimension == "hora":
            sql += ", EXTRACT(HOUR FROM mv.hora)::int AS dimension_value"
        else:
            sql += ", NULL AS dimension_value"

        sql += """
            FROM mv_kpi_summary_hourly mv
        """

        if dimension == "loja" or store_id or sub_brand_id:
            sql += " JOIN stores s ON mv.store_id = s.id"
        if dimension == "canal" or channel_id:
            sql += " JOIN channels c ON mv.channel_id = c.id"
        if sub_brand_id:
            sql += " JOIN sub_brands sb ON s.sub_brand_id = sb.id"

        sql += " WHERE mv.hora >= %(start_date)s AND mv.hora <= %(end_date)s"
        sql += " AND mv.sale_status_desc = 'COMPLETED'"

        params = {
            "start_date": start_date,
            "end_date": end_date
        }

        if store_id:
            sql += " AND mv.store_id = ANY(%(store_ids)s)"
            params["store_ids"] = store_id
        if channel_id:
            sql += " AND mv.channel_id = ANY(%(channel_ids)s)"
            params["channel_ids"] = channel_id
        if sub_brand_id:
            sql += " AND s.sub_brand_id = ANY(%(sub_brand_ids)s)"
            params["sub_brand_ids"] = sub_brand_id

        if dimension:
            sql += f" GROUP BY {'dimension_value' if dimension != 'hora' else 'EXTRACT(HOUR FROM mv.hora)'}"

        result = await run_in_threadpool(
            self.db_repo.execute_query,
            sql_query=sql,
            params=params
        )
        return result

    def _detect_aggregate_anomalies(
        self,
        current_data: list[dict],
        comparison_data: list[dict],
        metric: str
    ) -> list[dict]:
        anomalies = []

        current_total = 0.0
        for row in current_data:
            value = row.get("value", 0) or 0
            current_total += value
        
        comparison_total = 0.0
        for row in comparison_data:
            value = row.get("value", 0) or 0
            comparison_total += value

        if comparison_total == 0:
            return anomalies

        deviation = ((current_total - comparison_total) / comparison_total) * 100

        if deviation < -15:
            severity = "high" if deviation < -40 else "medium"
            anomalies.append({
                "type": "drop",
                "severity": severity,
                "metric": metric,
                "dimension_value": None,
                "current_value": current_total,
                "expected_value": comparison_total,
                "deviation_percentage": deviation,
                "message": f"Queda de {abs(deviation):.1f}% comparado ao período anterior",
                "period": {}
            })
        elif deviation > 30:
            severity = "high" if deviation > 80 else "medium"
            anomalies.append({
                "type": "spike",
                "severity": severity,
                "metric": metric,
                "dimension_value": None,
                "current_value": current_total,
                "expected_value": comparison_total,
                "deviation_percentage": deviation,
                "message": f"Aumento de {deviation:.1f}% comparado ao período anterior",
                "period": {}
            })

        return anomalies

    def _detect_dimension_anomalies(
        self,
        current_data: list[dict],
        comparison_data: list[dict],
        metric: str,
        dimension: str
    ) -> list[dict]:
        anomalies = []

        current_dict = {}
        for row in current_data:
            key = row.get("dimension_value")
            value = row.get("value", 0) or 0
            current_dict[key] = value

        comparison_dict = {}
        for row in comparison_data:
            key = row.get("dimension_value")
            value = row.get("value", 0) or 0
            comparison_dict[key] = value

        all_keys = set()
        for key in current_dict.keys():
            all_keys.add(key)
        for key in comparison_dict.keys():
            all_keys.add(key)

        for key in all_keys:
            current = current_dict.get(key, 0)
            comparison = comparison_dict.get(key, 0)

            if comparison == 0:
                continue

            deviation = ((current - comparison) / comparison) * 100

            if deviation < -15:
                severity = "high" if deviation < -40 else "medium"
                anomalies.append({
                    "type": "drop",
                    "severity": severity,
                    "metric": metric,
                    "dimension_value": str(key),
                    "current_value": current,
                    "expected_value": comparison,
                    "deviation_percentage": deviation,
                    "message": f"{dimension} '{key}' teve queda de {abs(deviation):.1f}%",
                    "period": {}
                })
            elif deviation > 30:
                severity = "high" if deviation > 80 else "medium"
                anomalies.append({
                    "type": "spike",
                    "severity": severity,
                    "metric": metric,
                    "dimension_value": str(key),
                    "current_value": current,
                    "expected_value": comparison,
                    "deviation_percentage": deviation,
                    "message": f"{dimension} '{key}' teve aumento de {deviation:.1f}%",
                    "period": {}
                })

        return anomalies

    def _detect_outliers(self, data: list[dict], metric: str) -> list[dict]:
        anomalies = []

        if not data or len(data) < 3:
            return anomalies

        values = []
        for row in data:
            value = row.get("value", 0) or 0
            values.append(value)
        
        total = 0.0
        for value in values:
            total += value
        mean = total / len(values)
        
        variance_sum = 0.0
        for value in values:
            diff = value - mean
            variance_sum += diff * diff
        variance = variance_sum / len(values)
        std_dev = variance ** 0.5

        if std_dev == 0:
            return anomalies

        threshold = 2.5 * std_dev

        for row in data:
            value = row.get("value", 0) or 0
            deviation_from_mean = abs(value - mean)

            if deviation_from_mean > threshold:
                deviation_percentage = (deviation_from_mean / mean * 100) if mean > 0 else 0
                severity = "high" if deviation_percentage > 150 else "medium"
                
                anomalies.append({
                    "type": "outlier",
                    "severity": severity,
                    "metric": metric,
                    "dimension_value": str(row.get("dimension_value", "N/A")),
                    "current_value": value,
                    "expected_value": mean,
                    "deviation_percentage": deviation_percentage,
                    "message": f"Valor atípico: {value:.2f} (média: {mean:.2f})",
                    "period": {}
                })

        return anomalies

    def _count_anomalies_by_severity(self, anomalies: list[dict], severity: str) -> int:
        count = 0
        for anomaly in anomalies:
            if anomaly.get("severity") == severity:
                count += 1
        return count

