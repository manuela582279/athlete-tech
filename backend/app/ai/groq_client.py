from __future__ import annotations

import json
from typing import Optional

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
                        "Voce e um biomecanico esportivo senior. Responda SEMPRE em JSON valido com os campos: "
                        "summary, technical_feedback (array), improvement_suggestions (array), "
                        "posture_corrections (array de objetos com area, issue, correction, injury_risk, priority), "
                        "statistics (objeto com average_stability, asymmetry_level, consistency_score, fatigue_tendency, symmetry_notes), "
                        "injury_prevention_tips (array), overall_assessment. Nao inclua nenhum texto fora do JSON."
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
            "Voce e um biomecanico esportivo experiente. Analise detalhadamente os dados abaixo e gere um feedback tecnico profundo.\n\n"
            "DADOS BIOMECANICOS:\n"
            f"- Angulo de joelho: media={metrics.knee_angle_avg}°, min={metrics.knee_angle_min}°, max={metrics.knee_angle_max}°\n"
            f"- Inclinacao do tronco: media={metrics.trunk_inclination_avg}°\n"
            f"- Estabilidade do quadril: {metrics.hip_stability_index}/100\n"
            f"- Alinhamento corporal: {metrics.body_alignment_score}/100\n"
            f"- Estabilidade do movimento: {metrics.movement_stability_score}/100\n"
            f"- Score tecnico geral: {metrics.technical_score}/100\n\n"
            "REQUERIDO NA RESPOSTA (formato JSON estrito):\n"
            "1. summary: resumo executivo da analise\n"
            "2. technical_feedback: array com 3-4 feedbacks tecnicos detalhados\n"
            "3. improvement_suggestions: array com 3-4 sugestoes de melhoria pratica\n"
            "4. posture_corrections: array de objetos {area, issue, correction, injury_risk: baixo/medio/alto, priority: 1-5}\n"
            "5. statistics: objeto com {average_stability, asymmetry_level, consistency_score, fatigue_tendency, symmetry_notes}\n"
            "6. injury_prevention_tips: array com 3-4 dicas de prevencao de lesoes baseadas nos dados\n"
            "7. overall_assessment: avaliacao geral com recomendacoes prioritarias\n\n"
            "Considere: riscos de lesao (joelhos, columna, quadril), eficiencia de movimento, qualidade tecnica e padroes de compensacao."
        )

    def _parse_json_content(self, content: str) -> dict:
        cleaned = content.strip().removeprefix("```json").removesuffix("```").strip()
        return json.loads(cleaned)

    def _fallback_feedback(self, metrics: BiomechanicsMetrics) -> InsightPayload:
        from app.schemas.analysis import MovementStatistics, PostureCorrection

        posture_corrections = []
        injury_prevention = []
        technical_feedback = []
        improvement_suggestions = []

        # Análise de Tronco
        if metrics.trunk_inclination_avg > 25:
            technical_feedback.append(
                f"Inclinação do tronco ELEVADA ({metrics.trunk_inclination_avg:.1f}°). "
                "Indica sobrecarga na coluna lombar e possível compensação em cadeia aberta."
            )
            posture_corrections.append(
                PostureCorrection(
                    area="Tronco/Coluna",
                    issue="Inclinação anterior excessiva",
                    correction="Fortalecer core, manter coluna neutra durante movimento, treinar isometria de extensores",
                    injury_risk="alto",
                    priority=5,
                )
            )
            injury_prevention.append("Evite flexão de tronco durante levantamento: transfer carga ao quadril")
        elif metrics.trunk_inclination_avg > 15:
            technical_feedback.append(
                f"Inclinação do tronco moderada ({metrics.trunk_inclination_avg:.1f}°). "
                "Há margem para melhoria no controle postural."
            )
            posture_corrections.append(
                PostureCorrection(
                    area="Tronco/Coluna",
                    issue="Inclinação anterior subótima",
                    correction="Trabalhar extensibilidade de cadeia posterior (alongamento isquiotibial e glúteo)",
                    injury_risk="médio",
                    priority=3,
                )
            )
        else:
            technical_feedback.append(
                f"Controle postural excelente ({metrics.trunk_inclination_avg:.1f}°). "
                "Tronco bem estabilizado durante movimento."
            )

        # Análise de Joelho
        knee_range = metrics.knee_angle_max - metrics.knee_angle_min
        if knee_range > 40:
            technical_feedback.append(
                f"Variação angular do joelho ALTA ({knee_range:.1f}°). "
                "Instabilidade ou compensação detectada durante a movimentação."
            )
            posture_corrections.append(
                PostureCorrection(
                    area="Joelho",
                    issue="Instabilidade angular excessiva",
                    correction="Fortalecer quadríceps e estabilizadores de joelho (isométricos), controle valgo/varo",
                    injury_risk="alto",
                    priority=4,
                )
            )
            injury_prevention.append("Risco de lesão ACL aumentado: trabalhe propriocepção e força excêntrica")
        elif knee_range > 25:
            technical_feedback.append(
                f"Variação angular do joelho aceitável ({knee_range:.1f}°). "
                "Padrão de movimento estável com controle adequado."
            )

        # Análise de Alinhamento
        if metrics.body_alignment_score < 60:
            technical_feedback.append(
                "ALINHAMENTO CORPORAL DEFICIENTE. Detectada assimetria significativa que compromete eficiência."
            )
            posture_corrections.append(
                PostureCorrection(
                    area="Alinhamento Geral",
                    issue="Assimetria corporal pronunciada",
                    correction="Avaliar mobilidade de quadril, considerar fisioterapia para correção postural",
                    injury_risk="alto",
                    priority=5,
                )
            )
            injury_prevention.append("Dedique 10-15min diários a alongamento específico para compensações musculares")
        elif metrics.body_alignment_score < 75:
            posture_corrections.append(
                PostureCorrection(
                    area="Alinhamento Geral",
                    issue="Leve assimetria detectada",
                    correction="Trabalhar simetria através de exercícios unilaterais",
                    injury_risk="médio",
                    priority=2,
                )
            )

        # Sugestões de Melhoria
        if metrics.hip_stability_index < 70:
            improvement_suggestions.append("Fortalecer glúteo medio e maximo: monster walks, clamshells, hip thrusts")
            injury_prevention.append("Quadril instável aumenta risco de lesão em joelho e coluna: priorize estabilização")
        
        improvement_suggestions.append(
            f"Trabalhar padrão motor repetidamente (5-10 series semana) para consolidar movimento eficiente"
        )
        improvement_suggestions.append(
            "Implementar aquecimento dinâmico focado em mobilidade de tornozelo-joelho-quadril-coluna"
        )
        improvement_suggestions.append(
            "Monitorar evolução com análise semanal de vídeo para comparar índices biomecanicos"
        )

        # Estatísticas de Movimento
        movement_stats = MovementStatistics(
            average_stability=round(
                (metrics.hip_stability_index + metrics.movement_stability_score) / 2, 1
            ),
            asymmetry_level=round(100 - metrics.body_alignment_score, 1),
            consistency_score=metrics.movement_stability_score,
            fatigue_tendency=round(max(0, metrics.trunk_inclination_avg * 2.5), 1),
            symmetry_notes=[
                "Maior estabilidade no lado esquerdo" if metrics.hip_stability_index > 60 else "Detectada assimetria L-R",
                f"Variação de angulo de joelho: {knee_range:.1f}° (ideal < 20°)"
                if knee_range > 20
                else f"Patterns joelho consistente: {knee_range:.1f}°",
            ],
        )

        return InsightPayload(
            summary=(
                f"Análise biomecanica completa. Score técnico geral: {metrics.technical_score}/100. "
                f"Estabilidade geral: {movement_stats.average_stability:.0f}/100. "
                "Pontos críticos identificados para otimização."
            ),
            technical_feedback=technical_feedback if technical_feedback else ["Movimento dentro dos padrões esperados"],
            improvement_suggestions=improvement_suggestions,
            posture_corrections=posture_corrections,
            statistics=movement_stats,
            injury_prevention_tips=injury_prevention,
            overall_assessment=(
                f"Análise priorizada: {len([p for p in posture_corrections if p.priority >= 4])} áreas críticas detectadas. "
                "Recomenda-se intervenção fisioterapeutica para otimização de movimento e prevenção de lesões."
            ),
        )
