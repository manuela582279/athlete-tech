from __future__ import annotations

import json

import httpx

from app.config import get_settings
from app.schemas.analysis import BiomechanicsMetrics, InsightPayload


class GroqClient:
    async def generate_analysis(self, metrics: BiomechanicsMetrics) -> InsightPayload:
        settings = get_settings()

        if not settings.groq_api_key:
            return self._fallback_feedback(metrics)

        prompt = self._build_prompt(metrics)

        headers = {
            "Authorization": f"Bearer {settings.groq_api_key}",
            "Content-Type": "application/json",
        }

        body = {
            "model": settings.groq_model,
            "temperature": 0.3,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "Voce e um biomecanico esportivo senior. Responda em JSON estrito com campos "
                        "summary, technical_feedback (array), improvement_suggestions (array)."
                    ),
                },
                {"role": "user", "content": prompt},
            ],
        }

        try:
            async with httpx.AsyncClient(timeout=35.0) as client:
                response = await client.post(
                    f"{settings.groq_base_url}/chat/completions",
                    headers=headers,
                    json=body,
                )
                response.raise_for_status()
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                parsed = self._parse_json_content(content)
                return InsightPayload(**parsed)
        except Exception:
            return self._fallback_feedback(metrics)

    def _build_prompt(self, metrics: BiomechanicsMetrics) -> str:
        return (
            "Analise os dados biomecanicos abaixo e gere feedback tecnico profissional para atleta. "
            "Considere riscos de lesao, eficiencia de movimento e qualidade tecnica.\n\n"
            f"knee_angle_avg: {metrics.knee_angle_avg}\n"
            f"knee_angle_min: {metrics.knee_angle_min}\n"
            f"knee_angle_max: {metrics.knee_angle_max}\n"
            f"trunk_inclination_avg: {metrics.trunk_inclination_avg}\n"
            f"hip_stability_index: {metrics.hip_stability_index}\n"
            f"body_alignment_score: {metrics.body_alignment_score}\n"
            f"movement_stability_score: {metrics.movement_stability_score}\n"
            f"technical_score: {metrics.technical_score}\n"
        )

    def _parse_json_content(self, content: str) -> dict:
        cleaned = content.strip().removeprefix("```json").removesuffix("```").strip()
        return json.loads(cleaned)

    def _fallback_feedback(self, metrics: BiomechanicsMetrics) -> InsightPayload:
        trunk_comment = (
            "O atleta apresenta inclinacao excessiva do tronco durante a fase principal do movimento."
            if metrics.trunk_inclination_avg > 20
            else "A inclinacao do tronco esta controlada e dentro do padrao esperado."
        )
        alignment_comment = (
            "Foi identificada assimetria de alinhamento corporal com potencial perda de eficiencia biomecanica."
            if metrics.body_alignment_score < 70
            else "O alinhamento corporal geral esta consistente ao longo da execucao."
        )

        return InsightPayload(
            summary=(
                "Analise automatica concluida com base em pose estimation. "
                f"Score tecnico geral: {metrics.technical_score}."
            ),
            technical_feedback=[
                trunk_comment,
                alignment_comment,
                (
                    "A variacao angular do joelho sugere necessidade de estabilizacao durante a transferencia de carga."
                    if metrics.knee_angle_max - metrics.knee_angle_min > 35
                    else "Controle angular de joelho estavel, com boa reproducibilidade de padrao motor."
                ),
            ],
            improvement_suggestions=[
                "Incluir blocos de fortalecimeto de core e cadeia posterior para maior estabilidade do tronco.",
                "Aplicar drills de controle unilateral com foco no alinhamento joelho-quadril-tornozelo.",
                "Monitorar evolucao semanal com nova captura de video para comparacao dos indices biomecanicos.",
            ],
        )
