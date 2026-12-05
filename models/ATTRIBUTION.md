# Créditos do modelo anatômico (`musculos.json`)

O boneco 3D da aba Plano usa malhas anatômicas reais, reduzidas para o celular por `tools/gerar-musculos.mjs`.

- **BodyParts3D**, © The Database Center for Life Science (DBCLS), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
- **Z-Anatomy**, de Gauthier Kervyn, licença [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). https://www.z-anatomy.com/
- Malhas alinhadas e reunidas pelo projeto **BodyExplorer** (Johan Bellander): https://github.com/JohanBellander/BodyExplorer

Adaptações: os músculos foram agrupados por região (peito, ombro, bíceps, tríceps, antebraço, costas, trapézio, abdômen, glúteo, quadríceps, posterior da coxa, panturrilha), os músculos profundos e as vértebras foram retirados, as malhas foram simplificadas com meshoptimizer e as posições foram quantizadas em 16 bits.

Por ter partes do Z-Anatomy, o arquivo `musculos.json` é distribuído sob **CC BY-SA 4.0**. Isso vale só para o modelo, não para o resto do código do app.
