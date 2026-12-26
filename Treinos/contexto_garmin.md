# Contexto de treinos para o Garmin Connect

Gerado em 2026-11-14. Fonte do passado: backup `biofit_backup` (Supabase). Fonte do futuro: `apps/treino/lib/programaMesos23.ts`.
Cargas em kg; séries no formato `kg×reps`. "Halter" = carga por halter.

## Situação atual
- Programa A→B→C→D→E em sequência. Meso 1 encerrado em 26/10 (sem deload). Meso 2 começou em 28/10.
- Meso 2, rodada 3 em andamento: já feitos A (12/11), B (13/11), C (14/11). **Próximo: D**, depois E, depois rodada 4 (A–E), rodada 5 = deload (metade das séries, −10% carga).
- Esforço Meso 2: R1 RIR 3 · R2 RIR 2 · R3 RIR 1–2 (isolados 1) · R4 RIR 1 (isolados 0–1).

## Equivalências de exercício (id do app → nome → busca sugerida no Garmin)
| id | Nome no app | Garmin (a confirmar na busca) |
| --- | --- | --- |
| supino-inclinado-maquina | Supino inclinado na máquina | Supino inclinado (máquina) |
| supino-maquina-convergente | Supino na máquina convergente | Supino (máquina) |
| puxada-frente-supinada | Puxada frente supinada | Puxada pela frente pegada supinada |
| puxada-frente-pronada | Puxada frente pronada | Puxada pela frente pegada pronada aberta |
| puxada-neutra-fechada | Puxada neutra fechada (triângulo) | Puxada pegada neutra |
| remada-baixa-triangulo | Remada baixa na polia (triângulo) | Remada sentada na polia |
| remada-apoio-peito-maquina | Remada apoio de peito (máquina) | Remada com apoio no peito |
| remada-cavalinho-apoio-peito | Remada cavalinho apoio de peito | Remada T-bar com apoio |
| remada-maquina-neutra | Remada máquina neutra | Remada sentada (máquina) |
| elevacao-lateral-halteres | Elevação lateral com halteres | Elevação lateral |
| elevacao-lateral-banco-inclinado | Elevação lateral no banco inclinado | Elevação lateral |
| face-pull-polia | Face pull | Face pull |
| rosca-bayesian-polia | Rosca bayesian (polia) | Rosca na polia (sem equivalente exato) |
| rosca-scott | Rosca Scott (máquina) | Rosca Scott |
| rosca-martelo-halteres | Rosca martelo | Rosca martelo |
| rosca-inclinada-halteres | Rosca inclinada | Rosca inclinada |
| triceps-barra-reta | Tríceps polia alta (barra reta) | Extensão de tríceps na polia |
| triceps-corda | Tríceps corda (pushdown) | Extensão de tríceps na polia (corda) |
| triceps-overhead-polia-corda | Tríceps overhead (corda) | Extensão de tríceps acima da cabeça (polia) |
| desenvolvimento-arnold | Desenvolvimento Arnold | Desenvolvimento Arnold |
| desenvolvimento-sentado-halteres | Desenvolvimento sentado | Desenvolvimento com halteres sentado |
| peck-deck | Peck deck | Crucifixo máquina (peck deck) |
| crucifixo-polia-baixa | Crucifixo polia baixa | Crucifixo na polia |
| crossover-polia-alta | Crossover polia alta | Crossover na polia |
| pullover-polia | Pullover na polia | Pullover na polia |
| crucifixo-inverso-polia-cruzada | Crucifixo inverso polia cruzada | Crucifixo inverso na polia |
| crucifixo-inverso-maquina | Crucifixo inverso máquina | Crucifixo inverso (máquina) |
| y-raise-prono | Y-raise em prono | Y-raise |
| extensao-toracica-prono | Extensão torácica em prono | Extensão de costas (superman) |
| remada-alta-polia-corda | Remada alta na polia (corda) | Remada alta na polia |
| graviton-neutra | Graviton neutra (assistida) | Barra assistida (graviton) |
| leg-press-45 | Leg press 45° | Leg press |
| leg-press-unilateral | Leg press unilateral | Leg press unilateral |
| hack-squat | Hack squat | Hack squat |
| agachamento-smith | Agachamento no Smith | Agachamento no Smith |
| flexora-sentada | Flexora sentada | Flexão de perna sentado |
| flexora-deitada | Flexora deitada | Flexão de perna deitado |
| cadeira-extensora | Cadeira extensora | Extensão de perna |
| elevacao-pelvica-maquina | Elevação pélvica (máquina) | Elevação pélvica / hip thrust |
| panturrilha-em-pe | Panturrilha em pé | Elevação de panturrilha em pé |
| panturrilha-sentado | Panturrilha sentado | Elevação de panturrilha sentado |
| abdominal-polia-alta | Abdominal na polia alta | Abdominal na polia (crunch) |
| prancha-lateral | Prancha lateral | Prancha lateral |

## FUTURO — Meso 2 (a criar no Garmin: "BioFIT Meso2 A–E")
Formato: exercício — séries × reps — descanso. Carga de partida = última registrada (seção Passado).

### A — Upper (22 séries)
1. Supino inclinado máquina — 3 × 6-10 — 2-3 min (última, 12/11: 55×10 55×9 55×10)
2. Puxada frente supinada — 3 × 8-12 — 2 min (última: 65×11 70×10 75×8)
3. Remada baixa triângulo — 3 × 8-12 — 2 min (última: 82,5×9)
4. Elevação lateral halteres — 4 × 12-20 — 60-90 s (última: 10×15 10×15 10×14 10×14)
5. Face pull polia — 3 × 12-20 — 60-90 s (última: 12,5×15)
6. Rosca bayesian polia — 3 × 10-15 — 60 s — biset com 7 (última: 10×14)
7. Tríceps barra reta — 3 × 8-12 — 60 s — biset com 6 (última: 30×10 30×10 32,5×10)

### B — Lower (23)
1. Leg press 45 — 4 × 8-12 — 2-3 min (última: 60×10 70×10 70×10 70×8)
2. Flexora sentada — 4 × 8-12 — 2 min (última: 80×12 80×11 80×11 80×10)
3. Cadeira extensora — 3 × 10-15 — 90 s (última: 50×11)
4. Elevação pélvica máquina — 4 × 8-12 — 90 s (última: 20×8 de 11/11)
5. Panturrilha em pé — 5 × 10-15 — 60 s (última: 40×15)
6. Abdominal polia alta — 3 × 10-15 — 60 s (última: 57,5×14)

### C — Push (23)
1. Supino máquina convergente — 4 × 6-10 — 2-3 min (última: 85×8 85×9 85×9 85×9)
2. Desenvolvimento Arnold — 4 × 8-12 — 2 min — halter (última: 16×10 16×11 18×10 18×10)
3. Peck deck — 4 × 10-15 — 90 s (última: 72,5×14 80×12 80×12 80×12)
4. Crucifixo polia baixa (ascendente) — 3 × 10-15 — 90 s (última: 10×14)
5. Elevação lateral banco inclinado — 4 × 12-20 — 60 s — halter (última: 8×12)
6. Tríceps overhead corda — 4 × 10-15 — 60-90 s (última: 25×12 de 09/11)

### D — Pull (23)  ← próximo treino
1. Puxada neutra fechada (triângulo) — 3 × 8-12 — 2 min (última: 70×10 75×10 75×10)
2. Remada cavalinho apoio de peito — 3 × 8-12 — 2 min (última: 45×10)
3. Pullover polia — 3 × 10-15 — 90 s (última: 25×12 25×10 25×10)
4. Crucifixo inverso polia cruzada — 4 × 12-20 — 60-90 s (última: 7,5×14)
5. Y-raise prono — 3 × 12-15 — 60 s (última: 7×14)
6. Extensão torácica prono — 3 × 8-12 — 60 s — peso corporal
7. Rosca martelo — 4 × 10-12 — 60-90 s — halter (última: 14×12)

### E — Legs (23)
1. Hack squat — 4 × 6-10 — 2-3 min (última: 40×8 ×4)
2. Flexora deitada — 4 × 10-15 — 2 min (última: 45×10 45×10 50×9 50×9)
3. Leg press unilateral — 3 × 8-12 — 2 min — carga total do carrinho (última: 70×10 80×10 80×10)
4. Elevação pélvica máquina — 4 × 8-12 — 90 s (última: 20×8)
5. Panturrilha sentado — 5 × 12-20 — 60 s (última: 22×15)
6. Prancha lateral — 3 × 30-45 s/lado — 45 s — peso corporal

## FUTURO — Meso 3 (depois do deload do Meso 2)
- A: supino inclinado máq 3×5-8 (partida 55) · puxada frente pronada 3×6-10 (75) · remada apoio peito máq 3×8-12 · elevação lateral halteres 4×12-20 · face pull 3×12-20 · rosca Scott 4×8-12 (biset) · tríceps corda 3×10-15 (biset)
- B: hack squat 4×5-8 · flexora sentada 4×8-12 · leg press 45 3×8-12 · elevação pélvica 4×6-10 · panturrilha em pé 5×8-12 · abdominal polia alta 3×8-12
- C: supino convergente 4×5-8 · desenvolvimento sentado halteres 4×6-10 · crossover polia alta 3×10-15 · elevação lateral banco inclinado 4×12-20 · tríceps overhead corda 4×10-15 · peck deck 4×10-15
- D: graviton neutra 3×5-8 (registrar assistência) · remada máquina neutra 3×8-12 · remada alta polia corda 3×12-15 · crucifixo inverso máquina 4×12-20 · Y-raise 3×12-15 · extensão torácica 3×8-12 · rosca inclinada 4×10-12
- E: agachamento Smith 3×6-10 · flexora deitada 5×10-15 · cadeira extensora 3×12-15 · elevação pélvica 4×8-12 · panturrilha sentado 5×10-15 · prancha lateral 3×30-45 s/lado
- Esforço Meso 3: R1 RIR 2 · R2 1-2 · R3 1 (isolados 0-1) · R4 1 (0 na última série do isolado)

## PASSADO (ULPPL, desde 04/10; antes disso houve PPL, de 10/08 a 03/10, não listado aqui)
Meso 1 (04/10 a 26/10)
- 04/10 A: desenv. máq 30×12 35×15 · face pull 12×17 12×15 12×14 · puxada pronada 50×8 70×9 70×9 · remada apoio peito 67×10 ×3 · rosca polia baixa 12×12 15×15 · supino incl. máq 50×8 50×8 50×6 · tríceps corda 15×12 15×15
- 05/10 C: crossover 12×13 12×13 25×12 · desenv. sentado 18×12 20×10 20×10 · elev. lateral polia 5×15 5×15 5×15 5×12 · supino convergente 70×9 80×8 85×8 90×8 · tríceps overhead 17×14 17×13 17×12
- 06/10 B: flexora sentada 75×11 75×9 75×7 · hack 30×10 ×3 · leg press 50×12 ×3 · panturrilha em pé 45×12 ×4
- 07/10 D: graviton 14×9 ×3 · remada máq neutra 40×10 50×9 50×10 · remada unilateral halter 24×10 28×10 28×10 · rosca inclinada 12×11 ×3 · Y-raise 5×15 6×15 6×14
- 09/10 A: desenv. máq 30×12 30×15 · face pull 12×17 ×3 · puxada pronada 70×10 ×3 · remada apoio 40×10 ×3 · rosca 17,5×10 ×2 · supino incl. 50×8 ×3 · tríceps corda 17,5×14 ×2
- 10/10 B: pélvica 15×10 ×3 · flexora sentada 80×10 ×3 · hack 35×7 35×8 35×8 · leg press 55×10 ×3 · panturrilha 45×12 ×4
- 12/10 C: abdominal 50×13 ×3 · crossover 12×13 ×3 · desenv. sentado 20×11 ×3 · elev. lateral 5×15 ×4 · supino conv. 70×9 ×4 · tríceps overhead 20×14 ×3
- 13/10 D: graviton 14×10 ×3 · remada máq 40×10 ×3 · remada unilateral 26×10 ×3 · rosca inclinada 12×11 ×3
- 14/10 E: agachamento Smith 30×8 ×3 · búlgaro 10×10 ×3 · extensora 50×10 ×3 · flexora deitada 45×10 ×3 · panturrilha sentado 25×12 ×4
- 15/10 A: desenv. máq 40×10 ×2 · face pull 15×12 ×3 · puxada pronada 70×10 75×7 75×7 · remada apoio 45×9 ×3 · rosca 20×10 ×2 · supino incl. 55×9 ×3 · tríceps corda 20×12 ×2
- 16/10 B: abdominal 50×13 ×3 · flexora sentada 80×10 ×3 · hack 35×8 ×3 · leg press 55×11 60×10 60×9 · panturrilha 50×13 ×4
- 17/10 C: crossover 15×12 ×3 · desenv. sentado 20×12 ×3 · elev. lateral 5×15 5×15 7,5×10 7,5×10 · supino conv. 75×9 80×9 85×8 85×8 · tríceps overhead 22,5×12 ×3
- 19/10 D: graviton 1×7 ×3 · remada máq 40×10 ×3 · remada unilateral 26×10 ×3 · rosca inclinada 12×12 12×12 12×10 · Y-raise 6×15 ×3
- 20/10 E: agachamento Smith 30×9 ×3 · extensora 50×10 ×3 · flexora deitada 45×11 45×11 45×9 · panturrilha sentado 20×15 ×4
- 21/10 A: desenv. máq 40×11 ×2 · face pull 12,5×16 ×3 · puxada pronada 75×8 ×3 · remada apoio 45×10 ×3 · rosca 20×13 ×2 · supino incl. 55×9 ×3 · tríceps corda 20×14 ×2
- 23/10 B: abdominal 57,5×13 ×3 · flexora sentada 80×10 ×3 · hack 40×8 ×3 · leg press 60×11 ×3 · panturrilha 50×13 ×4
- 24/10 C: crossover 15×12 ×3 · desenv. sentado 22×10 ×3 · elev. lateral 5×15 ×4 · supino conv. 85×9 ×4 · tríceps overhead 22,5×13 ×3
- 25/10 D: remada máq 40×11 ×3 · remada unilateral 26×10 ×3 · rosca inclinada 14×10 ×3 · Y-raise 6×15 7×13 8×13
- 26/10 E: agachamento Smith 30×10 40×8 40×8 · búlgaro 10×10 ×3 · extensora 50×10 ×3 · flexora deitada 45×10 ×3 · panturrilha sentado 20×15 ×4

Meso 2 (desde 28/10)
- 28/10 A (R1): abdominal 57,5×14 65×12 65×10 · elev. lateral 8×19 9×18 9×17 9×16 · face pull 12,5×15 12,5×17 12,5×17 · puxada supinada 65×10 70×10 70×10 · remada baixa 75×10 75×11 75×10 · rosca bayesian 10×13 ×3 · supino incl. halteres 20×10 26×10 26×10 · tríceps barra reta 25×15 27,5×14 30×12
- 02/11 C (R1): crucifixo polia baixa 10×12 ×3 · Arnold 15×12 16×11 16×10 16×10 · elev. lateral banco 8×20 10×13 10×12 10×12 · peck deck 72,5×13 72,5×14 80×10 80×10 · supino reto halteres 22,5×10 27,5×10 ×3 · tríceps overhead 25×15 27,5×11 ×3
- 03/11 D (R1): crucifixo inverso 7,5×14 7,5×13 7,5×12 7,5×12 · pullover 25×15 27,5×10 27,5×10 · puxada neutra 70×12 80×10 80×10 · remada cavalinho 45×10 ×3 · rosca martelo 12×14 14×12 14×12 14×10 · Y-raise 7×14 ×3
- 04/11 E (R1): pélvica 15×12 20×10 20×9 20×8 · flexora deitada 45×10 45×11 45×11 45×8 · hack 40×8 40×9 40×8 40×8 · leg press unilateral 70×10 ×3 · panturrilha sentado 20×15 ×5
- 05/11 A (R2): elev. lateral 10×14 ×3 10×11 · puxada supinada 65×11 70×10 75×8 · remada baixa 82,5×8 ×3 · supino incl. máq 55×9 ×3
- 08/11 B (R2): abdominal 57,5×14 ×3 · extensora 50×11 ×3 · pélvica 20×10 ×3 (+1 série incompleta) · flexora sentada 80×11 ×4 · leg press 60×10 ×3 (+1 incompleta) · panturrilha em pé 50×14 ×5
- 09/11 C (R2): crucifixo polia baixa 10×13 ×3 · Arnold 16×9 16×10 16×10 16×9 · elev. lateral banco 8×13 ×4 · peck deck 72,5×11 ×4 · supino conv. 85×9 85×9 85×8 85×8 · tríceps overhead 25×12 ×4
- 10/11 D (R2): crucifixo inverso 7,5×14 ×4 · pullover 25×12 25×10 25×10 · puxada neutra 70×10 75×10 75×10 · remada cavalinho 45×10 ×3 · rosca martelo 14×12 ×4 · Y-raise 7×14 ×3
- 11/11 E (R2): pélvica 20×8 ×3 · flexora deitada 45×10 45×10 50×9 50×9 · hack 40×8 ×4 · leg press unilateral 70×10 80×10 80×10 · panturrilha sentado 22×15 ×5
- 12/11 A (R3): elev. lateral 10×15 10×15 10×14 10×14 · face pull 12,5×15 ×3 · remada baixa 82,5×9 ×3 · rosca bayesian 10×14 ×3 · supino incl. máq 55×10 55×9 55×10 · tríceps barra reta 30×10 30×10 32,5×10
- 13/11 B (R3): abdominal 57,5×14 ×3 · extensora 50×11 ×3 · flexora sentada 80×12 80×11 80×11 80×10 · leg press 60×10 70×10 70×10 70×8 · panturrilha em pé 40×15 ×5
- 14/11 C (R3): crucifixo polia baixa 10×14 ×3 · Arnold 16×10 16×11 18×10 18×10 · elev. lateral banco 8×12 ×3 · peck deck 72,5×14 80×12 80×12 80×12 · supino conv. 85×8 85×9 85×9 85×9

Observações: o log antigo (PPL, ids `b1-*`) não foi traduzido. O treino de 05/11 A e 14/11 C têm menos séries registradas que o previsto (sessão incompleta ou registro parcial).
