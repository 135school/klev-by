// База советов «Как ловить сегодня».
// Поля: id, topic, when (условия), text, confidence (practice | medium | folklore), priority.
// confidence: practice — устойчивое наблюдение, medium — частый рабочий приём,
// folklore — народная примета (влияет на балл слабо).
window.ADVICE = [
  {
    "id": "wind-light",
    "topic": "weather",
    "when": { "windGt": 0.5, "windLt": 3.5 },
    "text": "Лёгкий ветер создаёт рябь: рыба у берега менее осторожна. Ловите у подветренного берега, где волна сносит корм.",
    "confidence": "practice",
    "priority": 55
  },
  {
    "id": "wind-calm",
    "topic": "weather",
    "when": { "windLt": 1.0 },
    "text": "Штиль и гладкая вода: на мели рыба осторожнее. Помогают дальний заброс, тонкая снасть и бровки поглубже.",
    "confidence": "practice",
    "priority": 58
  },
  {
    "id": "wind-fresh",
    "topic": "weather",
    "when": { "windGt": 3.5, "windLt": 6.5 },
    "text": "Свежий ветер нагоняет корм к подветренному берегу: мирная рыба держится там, хищник караулит у границы мутной воды.",
    "confidence": "practice",
    "priority": 66
  },
  {
    "id": "wind-strong",
    "topic": "weather",
    "when": { "windGt": 6.5 },
    "text": "Сильный ветер и волна: выбирайте закрытый залив или подветренный берег, забрасывайте ближе к укрытию.",
    "confidence": "practice",
    "priority": 75
  },
  {
    "id": "wind-gust",
    "topic": "weather",
    "when": { "gustGt": 12 },
    "text": "Порывы до 12 м/с и больше: следите за снастью у берега и берите более тяжёлый груз, чтобы контролировать заброс.",
    "confidence": "practice",
    "priority": 70
  },
  {
    "id": "wind-south-cold",
    "topic": "weather",
    "when": { "months": [10, 11, 0, 1, 2, 3], "windDirIn": ["Ю", "ЮВ", "ЮЗ"], "windGt": 1.5 },
    "text": "Ветер с юга в холодный сезон обычно приносит потепление — активность рыбы может подрасти. Стоит проверить знакомые точки.",
    "confidence": "medium",
    "priority": 60
  },
  {
    "id": "wind-north-cold",
    "topic": "weather",
    "when": { "months": [10, 11, 0, 1, 2, 3], "windDirIn": ["С", "СВ", "СЗ"], "windGt": 1.5 },
    "text": "Ветер с севера в холодный сезон несёт похолодание: рыба отходит глубже, поклёвки реже. Ищите глубокие бровки и ямы.",
    "confidence": "medium",
    "priority": 60
  },
  {
    "id": "wind-south-warm",
    "topic": "weather",
    "when": { "months": [4, 5, 6, 7, 8], "windDirIn": ["Ю", "ЮВ", "ЮЗ"], "windGt": 1.5 },
    "text": "Ветер с юга в тёплый сезон прогревает воду у берега — мирная рыба активнее на мелководье и в траве.",
    "confidence": "medium",
    "priority": 58
  },
  {
    "id": "wind-north-warm",
    "topic": "weather",
    "when": { "months": [4, 5, 6, 7, 8], "windDirIn": ["С", "СВ", "З", "СЗ"], "windGt": 1.5 },
    "text": "Ветер с севера или запада в тёплый сезон приносит прохладу: мирная рыба отходит на глубину, а хищник может держаться у травы.",
    "confidence": "medium",
    "priority": 56
  },
  {
    "id": "pressure-stable",
    "topic": "weather",
    "when": { "pressureTrendGt": -1.2, "pressureTrendLt": 1.2 },
    "text": "Давление стабильное — один из самых надёжных факторов клёва. Рыба спокойно кормится на привычных местах.",
    "confidence": "practice",
    "priority": 62
  },
  {
    "id": "pressure-falling",
    "topic": "weather",
    "when": { "pressureTrendLt": -1.5 },
    "text": "Давление падает: перед сменой погоды мирная рыба часто активизируется. Не пропустите ближайшие часы.",
    "confidence": "medium",
    "priority": 66
  },
  {
    "id": "pressure-rising",
    "topic": "weather",
    "when": { "pressureTrendGt": 1.5 },
    "text": "Давление растёт: рыба часто становится капризнее. Уменьшайте порции прикормки, пробуйте разные горизонты.",
    "confidence": "medium",
    "priority": 64
  },
  {
    "id": "pressure-low",
    "topic": "weather",
    "when": { "pressureLt": 738 },
    "text": "Пониженное давление: хищник активнее, мирная рыба держится глубже и берёт осторожнее. Ставка на активный поиск хищника.",
    "confidence": "medium",
    "priority": 54
  },
  {
    "id": "pressure-high",
    "topic": "weather",
    "when": { "pressureGt": 762 },
    "text": "Высокое давление и ясная погода: рыба стоит на глубинах и у бровок, лучше работает раннее утро и сумерки.",
    "confidence": "medium",
    "priority": 56
  },
  {
    "id": "cloud-overcast",
    "topic": "weather",
    "when": { "cloudGt": 80 },
    "text": "Пасмурно: рассеянный свет делает рыбу смелее у берега. Мирная рыба может стоять мельче обычного, хищник выходит из укрытий.",
    "confidence": "practice",
    "priority": 54
  },
  {
    "id": "cloud-clear",
    "topic": "weather",
    "when": { "cloudLt": 25 },
    "text": "Ясно и солнечно: держитесь в тени берега, у травы и коряжника, а лучший клёв ищите на зорях.",
    "confidence": "practice",
    "priority": 52
  },
  {
    "id": "precip-rain",
    "topic": "weather",
    "when": { "precipGt": 0.4, "airGt": 8 },
    "text": "Тёплый дождь оживляет клёв мирной рыбы: в воде смывается корм, а рябь скрывает снасти. Следите за усилением ветра.",
    "confidence": "medium",
    "priority": 60
  },
  {
    "id": "precip-cold-rain",
    "topic": "weather",
    "when": { "precipGt": 0.4, "airLt": 5 },
    "text": "Холодный дождь со снегом: клёв короткий и вялый. Сосредоточьтесь на одном проверенном месте и не тратьте время на поиск.",
    "confidence": "medium",
    "priority": 62
  },
  {
    "id": "air-frost",
    "topic": "weather",
    "when": { "airLt": -5, "months": [11, 0, 1, 2] },
    "text": "Мороз: одевайтесь теплее и сокращайте время на поиск. Рыба держится на глубоких местах, поклёвки короткие.",
    "confidence": "practice",
    "priority": 50
  },
  {
    "id": "air-heat",
    "topic": "weather",
    "when": { "airGt": 25, "months": [4, 5, 6, 7] },
    "text": "Жара: днём рыба уходит в тень, к траве и на глубину. Лучшие часы — раннее утро и вечер, ночью активен лещ и сом.",
    "confidence": "practice",
    "priority": 64
  },
  {
    "id": "moon-full",
    "topic": "moon",
    "when": { "moonIllumGt": 0.9 },
    "text": "Полнолуние: по приметам мирная рыба осторожнее днём, а ночной хищник активнее. Ориентируйтесь больше на погоду и воду.",
    "confidence": "folklore",
    "priority": 34
  },
  {
    "id": "moon-new",
    "topic": "moon",
    "when": { "moonIllumLt": 0.1 },
    "text": "Новолуние: по приметам клёв мирной рыбы лучше, чем в полнолуние. Влияние слабое — проверяйте на водоёме.",
    "confidence": "folklore",
    "priority": 34
  },
  {
    "id": "moon-waxing",
    "topic": "moon",
    "when": { "moonWaxing": true, "moonIllumGt": 0.25, "moonIllumLt": 0.75 },
    "text": "Луна растёт: по приметам хищник активнее на вечерних зорях. Примета слабая, но стоит проверить знакомые точки вечером.",
    "confidence": "folklore",
    "priority": 30
  },
  {
    "id": "moon-waning",
    "topic": "moon",
    "when": { "moonWaxing": false, "moonIllumGt": 0.25, "moonIllumLt": 0.75 },
    "text": "Луна убывает: по приметам лучше работают утренние зори. На балл влияет слабо — главное погода и температура воды.",
    "confidence": "folklore",
    "priority": 30
  },
  {
    "id": "water-cold",
    "topic": "water",
    "when": { "waterLt": 5 },
    "text": "Холодная вода: обмен веществ замедлен. Уменьшайте приманки и наживки, делайте паузы, кормите скупо и точно.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "water-cool",
    "topic": "water",
    "when": { "waterGt": 5, "waterLt": 10 },
    "text": "Вода прохладная: рыба держится средних глубин и бровок, активна в тёплые часы дня. Животные наживки работают лучше растительных.",
    "confidence": "practice",
    "priority": 74
  },
  {
    "id": "water-warm",
    "topic": "water",
    "when": { "waterGt": 18, "waterLt": 24 },
    "text": "Тёплая вода: мирная рыба активна в траве и на мелководье, хищник держится у границы травы. Лучшие часы — зори.",
    "confidence": "practice",
    "priority": 72
  },
  {
    "id": "water-hot",
    "topic": "water",
    "when": { "waterGt": 24 },
    "text": "Очень тёплая вода: кислорода меньше. Ищите родники, тень, глубину; мирная рыба лучше берёт ночью и на рассвете.",
    "confidence": "practice",
    "priority": 76
  },
  {
    "id": "water-anomaly-warm",
    "topic": "water",
    "when": { "tempDeltaGt": 2 },
    "text": "Вода теплее обычного для этого времени: рыба активнее, чем обычно в сезон. Смелее пробуйте мелководье и траву.",
    "confidence": "medium",
    "priority": 68
  },
  {
    "id": "water-anomaly-cold",
    "topic": "water",
    "when": { "tempDeltaLt": -2 },
    "text": "Вода холоднее обычного для этого времени: ищите тёплые участки — мелководья, затишья, места впадения ручьёв.",
    "confidence": "medium",
    "priority": 70
  },
  {
    "id": "water-flowing",
    "topic": "water",
    "when": { "flowing": true },
    "text": "На течении рыба держится за перекатами, у ям и на границе быстрой и спокойной воды. Проводку ведите естественно, снос приманки — ваш друг.",
    "confidence": "practice",
    "priority": 70
  },
  {
    "id": "water-clarity-muddy",
    "topic": "water",
    "when": { "clarity": "мутная" },
    "text": "Мутная вода: рыба хуже видит, но лучше слышит. Работают шумные приманки, крупный силикон, виброхвосты и резкая игра; держитесь ближе к укрытиям.",
    "confidence": "practice",
    "priority": 64
  },
  {
    "id": "water-clarity-clear",
    "topic": "water",
    "when": { "clarity": "прозрачная" },
    "text": "Прозрачная вода: рыба осторожна. Тонкая снасть, естественные цвета, дальний заброс и маскировка у берега.",
    "confidence": "practice",
    "priority": 64
  },
  {
    "id": "water-shallow",
    "topic": "water",
    "when": { "depthLt": 3 },
    "text": "Мелкий водоём быстро прогревается и быстро остывает: следите за погодой, а рыбу ищите у травы, коряг и ямок.",
    "confidence": "medium",
    "priority": 58
  },
  {
    "id": "water-deep",
    "topic": "water",
    "when": { "depthGt": 10 },
    "text": "Глубокий водоём медленно меняет температуру: на глубине вода холоднее, у берега теплее. Пробуйте несколько горизонтов.",
    "confidence": "medium",
    "priority": 56
  },
  {
    "id": "ice-covered",
    "topic": "ice",
    "when": { "ice": true },
    "text": "Водоём подо льдом: работают мормышка с мотылём, балансиры, жерлицы. Активно ищите рыбу, пробурьте серию лунок от берега к глубине.",
    "confidence": "practice",
    "priority": 85
  },
  {
    "id": "ice-thaw",
    "topic": "ice",
    "when": { "ice": true, "months": [1, 2, 3], "airGt": 1 },
    "text": "Оттепель на льду: рыба подходит к берегу и к устьям ручьёв, клюёт активнее. Проверяйте лунки у кромки и на выходах из ям.",
    "confidence": "practice",
    "priority": 82
  },
  {
    "id": "season-spring-start",
    "topic": "season",
    "when": { "months": [2, 3], "waterGt": 3, "waterLt": 10 },
    "text": "Весенний прогрев: рыба идёт к берегу и в заливы, к траве и прогреваемым мелководьям. Поплавок и фидер с мотылём — первые в очереди.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "season-summer-grass",
    "topic": "season",
    "when": { "months": [5, 6, 7], "waterGt": 16 },
    "text": "Летняя трава: ищите окна и кромку водорослей. Утром и вечером мирная рыба кормится в траве, днём хищник держится у её границ.",
    "confidence": "practice",
    "priority": 76
  },
  {
    "id": "season-autumn-zhor",
    "topic": "season",
    "when": { "months": [8, 9, 10], "waterGt": 6 },
    "text": "Осенний жор: хищник набирает вес и охотится на глубинах и бровках. Ставьте приманки крупнее, не спешите с проводкой.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "season-winter-deep",
    "topic": "season",
    "when": { "months": [11, 0, 1], "ice": true },
    "text": "Глухозимье: рыба малоподвижна. Ищите глубины, ямы и перепады, играйте мормышкой с длинными паузами и меняйте наживку.",
    "confidence": "practice",
    "priority": 78
  },
  {
    "id": "predator-dawn-dusk",
    "topic": "tactics",
    "when": { "groups": ["predator"], "dayPart": ["dawn", "dusk"] },
    "text": "Хищник активен на зорях: облавливайте бровки, выходы из ям и границу травы, ведите приманку быстрее в поиске.",
    "confidence": "practice",
    "priority": 76
  },
  {
    "id": "predator-night",
    "topic": "tactics",
    "when": { "groups": ["predator"], "dayPart": ["night"], "months": [4, 5, 6, 7, 8] },
    "text": "Ночью хищник подходит к мелководьям и устьям: крупные воблеры, джеркбейты, живец. Держитесь тише и без лишнего света.",
    "confidence": "medium",
    "priority": 66
  },
  {
    "id": "predator-autumn",
    "topic": "tactics",
    "when": { "groups": ["predator"], "months": [8, 9, 10] },
    "text": "Осенью хищник охотится стаями: ищите чаек и котлы малька. Джиг с паузами и крупные виброхвосты — основная ставка.",
    "confidence": "practice",
    "priority": 74
  },
  {
    "id": "predator-winter",
    "topic": "tackle",
    "when": { "groups": ["predator"], "ice": true },
    "text": "Зимой хищника ищите с балансиром и жерлицами у перепадов глубин и устьев. Сверлите несколько лунок и обходите их по кругу.",
    "confidence": "practice",
    "priority": 78
  },
  {
    "id": "peaceful-groundbait",
    "topic": "groundbait",
    "when": { "groups": ["peaceful"], "waterGt": 10 },
    "text": "Тёплая вода: мирная рыба отзывается на прикормку. Начните с небольших порций, чтобы не перекормить точку.",
    "confidence": "practice",
    "priority": 70
  },
  {
    "id": "peaceful-shallow",
    "topic": "tactics",
    "when": { "groups": ["peaceful"], "waterGt": 12, "depthLt": 4 },
    "text": "Мирная рыба на мелководье пуглива: маскируйтесь у берега, забрасывайте дальше и держите оснастку лёгкой.",
    "confidence": "medium",
    "priority": 60
  },
  {
    "id": "peaceful-night",
    "topic": "tactics",
    "when": { "groups": ["peaceful", "bottom"], "dayPart": ["night"], "months": [4, 5, 6, 7], "waterGt": 14 },
    "text": "Тёплой ночью лещ, карась и линь выходят кормиться на мелководья и в траву. Поплавок или фидер с ночной подсветкой.",
    "confidence": "medium",
    "priority": 68
  },
  {
    "id": "salmonid-cold",
    "topic": "tactics",
    "when": { "groups": ["salmonid"], "waterLt": 14 },
    "text": "Лососевые любят холодную воду: ищите быстрые перекаты, тень и ключи. Мушки, микроджиг и лёгкие колебалки.",
    "confidence": "practice",
    "priority": 68
  },
  {
    "id": "schuka-spring",
    "topic": "tactics",
    "when": { "species": ["schuka"], "months": [2, 3, 4], "waterLt": 12 },
    "text": "Весенняя щука держится у травы, в заливах и у устьев ручьёв. Небольшие воблеры и вертушки ведите медленно.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "schuka-autumn",
    "topic": "tactics",
    "when": { "species": ["schuka"], "months": [8, 9, 10], "waterGt": 4 },
    "text": "Осенняя щука набирает вес: крупные приманки, джиг на свалах и у травы, медленная ступенька с паузами.",
    "confidence": "practice",
    "priority": 82
  },
  {
    "id": "schuka-winter",
    "topic": "tackle",
    "when": { "species": ["schuka"], "ice": true },
    "text": "Щука со льда: жерлицы у перепадов глубин и у травы, балансиры и зимние блёсны. В оттепель поклёвки чаще.",
    "confidence": "practice",
    "priority": 84
  },
  {
    "id": "okun-winter",
    "topic": "tackle",
    "when": { "species": ["okun"], "ice": true },
    "text": "Окунь зимой — главная цель: мормышка с мотылём и балансиры. Ищите стаю, активно перемещайтесь между лунками.",
    "confidence": "practice",
    "priority": 84
  },
  {
    "id": "okun-summer",
    "topic": "tactics",
    "when": { "species": ["okun"], "months": [5, 6, 7], "waterGt": 14 },
    "text": "Летом окунь держится у коряжника, бровок и в тени. Утром и вечером берите мелкие вертушки и микроджиг, днём пробуйте глубину.",
    "confidence": "practice",
    "priority": 74
  },
  {
    "id": "okun-depth",
    "topic": "tactics",
    "when": { "species": ["okun"], "depthGt": 5, "waterGt": 8 },
    "text": "На глубоком водоёме стаи окуня смещаются за мальком: проверяйте бровки и свалы, начиная с верхних горизонтов.",
    "confidence": "medium",
    "priority": 60
  },
  {
    "id": "sudak-dusk",
    "topic": "tactics",
    "when": { "species": ["sudak"], "dayPart": ["dusk", "night"] },
    "text": "Судак выходит охотиться в сумерках: бровки, ямы и каменистое дно. Джиг с медленной проводкой и виброхвост — классика.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "sudak-autumn",
    "topic": "tactics",
    "when": { "species": ["sudak"], "months": [8, 9, 10] },
    "text": "Осенью судак идёт за стаями малька: ищите котлы и бровки, работают джиг, отводной поводок и живец.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "sudak-winter",
    "topic": "tackle",
    "when": { "species": ["sudak"], "ice": true },
    "text": "Судак со льда: балансиры и жерлицы у ям и бровок, лучше в утренние часы. Играйте с паузами и меняйте горизонт.",
    "confidence": "medium",
    "priority": 80
  },
  {
    "id": "lesh-dawn",
    "topic": "tactics",
    "when": { "species": ["lesh"], "dayPart": ["dawn"] },
    "text": "Лещ на рассвете выходит на бровки и илистые столы. Заранее закормите точку и ловите на мотыля, опарыша или бутерброд.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "lesh-autumn",
    "topic": "tactics",
    "when": { "species": ["lesh"], "months": [8, 9, 10] },
    "text": "Осенью лещ собирается в стаи на ямах и глубоких бровках. Кормите обильнее, а наживку подавайте на дне.",
    "confidence": "practice",
    "priority": 78
  },
  {
    "id": "lesh-winter",
    "topic": "tackle",
    "when": { "species": ["lesh"], "ice": true },
    "text": "Лещ со льда: глубина и ровное дно, мормышка с мотылём и зимний поплавок. Клёв волнообразный, наберитесь терпения.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "plotva-spring",
    "topic": "tactics",
    "when": { "species": ["plotva"], "months": [2, 3, 4] },
    "text": "Плотва одной из первых выходит к берегу и в заливы. Лёгкий поплавок, опарыш и мотыль, прикормка небольшими порциями.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "plotva-winter",
    "topic": "tactics",
    "when": { "species": ["plotva"], "ice": true },
    "text": "Плотва со льда клюёт на мормышку и зимний поплавок, особенно по первому и последнему льду. Мелкий мотыль и игра с паузами.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "plotva-summer",
    "topic": "tactics",
    "when": { "species": ["plotva"], "months": [5, 6, 7], "waterGt": 15 },
    "text": "Летом плотва держится у травы и на течении. Утром и вечером стабильно работает перловка, опарыш и лёгкая прикормка.",
    "confidence": "practice",
    "priority": 70
  },
  {
    "id": "karas-summer",
    "topic": "tactics",
    "when": { "species": ["karas-serebristy", "karas-zolotoy"], "months": [5, 6, 7], "waterGt": 16 },
    "text": "Карась в тёплой воде — на траве, в окнах и заливах. Утро и вечер, тонкая снасть, червь, опарыш или тесто.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "karas-garlic",
    "topic": "groundbait",
    "when": { "species": ["karas-serebristy", "karas-zolotoy", "lin"], "waterLt": 10 },
    "text": "В холодной воде карасю и линю часто добавляют в прикормку чеснок: пара зубчиков на кашу. Приём народный, но на многих водоёмах рабочий.",
    "confidence": "folklore",
    "priority": 66
  },
  {
    "id": "karas-winter",
    "topic": "tactics",
    "when": { "species": ["karas-serebristy", "karas-zolotoy"], "ice": true },
    "text": "Зимой карась почти не активен. Изредка берёт в оттепель на мелкого мотыля у травы и в заиленных ямах.",
    "confidence": "practice",
    "priority": 72
  },
  {
    "id": "lin-summer",
    "topic": "tactics",
    "when": { "species": ["lin"], "months": [5, 6, 7], "waterGt": 18 },
    "text": "Линь любит тёплые заиленные заводи с кувшинками. Ловите рано утром и вечером, прикормка с творогом и чесноком, наживка — червь.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "lin-cold",
    "topic": "tactics",
    "when": { "species": ["lin"], "waterLt": 10 },
    "text": "В холодной воде линь вялый и почти не кормится. Лучше переключиться на плотву, окуня или леща.",
    "confidence": "practice",
    "priority": 68
  },
  {
    "id": "karp-warm",
    "topic": "tactics",
    "when": { "species": ["karp", "sazan"], "months": [4, 5, 6, 7, 8], "waterGt": 18 },
    "text": "Карп активен в тёплой воде: утренние и вечерние часы, бровки и прогреваемые мелководья. Объёмная прикормка и бойлы или кукуруза.",
    "confidence": "practice",
    "priority": 80
  },
  {
    "id": "karp-groundbait",
    "topic": "groundbait",
    "when": { "species": ["karp", "sazan"], "waterGt": 16 },
    "text": "Для карпа важна не столько прикормка, сколько место и время: закормите точку кукурузой, горохом и пеллетсом заранее.",
    "confidence": "medium",
    "priority": 68
  },
  {
    "id": "som-night",
    "topic": "tactics",
    "when": { "species": ["som"], "months": [4, 5, 6, 7, 8], "dayPart": ["dusk", "night"] },
    "text": "Сом кормится ночью на мелководьях и у коряжника, днём отстаивается в ямах. Наживка — выползок, пучок червей или живец.",
    "confidence": "practice",
    "priority": 78
  },
  {
    "id": "golavl-summer",
    "topic": "tactics",
    "when": { "species": ["golavl", "yaz"], "months": [4, 5, 6, 7, 8], "dayPart": ["dawn", "day", "dusk"] },
    "text": "Голавль и жерех летом держатся на перекатах и у мостов. Утром и вечером — поверхностные приманки, кузнечик, майский жук.",
    "confidence": "practice",
    "priority": 76
  },
  {
    "id": "forel-cold",
    "topic": "tactics",
    "when": { "species": ["forel", "forel-ruchevaya", "kumzha"], "waterLt": 14 },
    "text": "Форель и кумжа любят холодную проточную воду: перекаты, ямки за камнями, тень. Мушки и лёгкие колебалки.",
    "confidence": "practice",
    "priority": 76
  },
  {
    "id": "nalim-night",
    "topic": "tactics",
    "when": { "species": ["nalim"], "months": [9, 10, 11, 0, 1, 2], "dayPart": ["dusk", "night"] },
    "text": "Налим активен в холодной воде и в сумерках: ямы, коряжник, каменистое дно. Наживка — пучок червей, живец, куриная печень.",
    "confidence": "practice",
    "priority": 78
  },
  {
    "id": "bait-moty-cold",
    "topic": "bait",
    "when": { "waterLt": 8 },
    "text": "В холодной воде лучшая наживка — мотыль: он шевелится и заметен на дне. Берите запас и храните в прохладе.",
    "confidence": "practice",
    "priority": 76
  },
  {
    "id": "bait-maggot",
    "topic": "bait",
    "when": { "waterGt": 8, "waterLt": 18 },
    "text": "В прохладной воде хорошо работают опарыш и червь. Комбинируйте их на крючке — «бутерброд» часто эффективнее одной наживки.",
    "confidence": "practice",
    "priority": 64
  },
  {
    "id": "bait-live",
    "topic": "bait",
    "when": { "waterGt": 6, "waterLt": 20, "months": [8, 9, 10, 11, 2, 3, 4] },
    "text": "В прохладной воде хищник предпочитает живца и мясные приманки. Проверяйте жерлицы и живцовые точки у травы и бровок.",
    "confidence": "medium",
    "priority": 62
  },
  {
    "id": "bait-vegetal",
    "topic": "bait",
    "when": { "waterGt": 20, "months": [4, 5, 6, 7, 8] },
    "text": "В тёплой воде мирная рыба охотно берёт растительные наживки: кукурузу, перловку, горох, тесто. Попробуйте добавить сладкий ароматизатор.",
    "confidence": "practice",
    "priority": 66
  },
  {
    "id": "gb-cold",
    "topic": "groundbait",
    "when": { "groups": ["peaceful", "bottom"], "waterLt": 8 },
    "text": "В холодной воде прикормка должна быть скупой: небольшая горсть кормового мотыля и сухарей. Главное — не насытить рыбу.",
    "confidence": "practice",
    "priority": 74
  },
  {
    "id": "gb-warm",
    "topic": "groundbait",
    "when": { "groups": ["peaceful", "bottom"], "waterGt": 16 },
    "text": "В тёплой воде работает растительная прикормка: каша, отруби, панировка, кукуруза. Стартуйте с нескольких шаров и добавляйте по мере затухания клёва.",
    "confidence": "practice",
    "priority": 70
  },
  {
    "id": "gb-river",
    "topic": "groundbait",
    "when": { "flowing": true, "groups": ["peaceful", "bottom"] },
    "text": "На течении прикормка должна быть тяжёлой и вязкой, чтобы держаться у дна. Кормушка или тяжёлый груз удерживают её в точке.",
    "confidence": "practice",
    "priority": 68
  },
  {
    "id": "gb-aroma",
    "topic": "groundbait",
    "when": { "groups": ["peaceful", "bottom"], "waterGt": 12 },
    "text": "Ароматизаторы работают по-разному: ваниль, кориандр и анис — для плотвы, леща и карася; в холодной воде дозируйте их осторожно.",
    "confidence": "medium",
    "priority": 50
  },
  {
    "id": "tackle-thin-clear",
    "topic": "tackle",
    "when": { "clarity": "прозрачная" },
    "text": "В прозрачной воде уменьшайте диаметр лески и поводка, ставьте крючки тоньше. Разница в 0,02 мм иногда решает исход рыбалки.",
    "confidence": "practice",
    "priority": 60
  },
  {
    "id": "tackle-feeder",
    "topic": "tackle",
    "when": { "windGt": 3.5, "waterGt": 8 },
    "text": "При ветре и волне фидер с кормушкой удобнее поплавка: оснастка стабильнее держится на дне, а прикормка остаётся в точке.",
    "confidence": "medium",
    "priority": 56
  },
  {
    "id": "tackle-float",
    "topic": "tackle",
    "when": { "depthLt": 2.5, "waterGt": 8 },
    "text": "На мелководье и в траве поплавок точнее и тише фидера. Отпуск — по глубине, наживка — чуть выше дна.",
    "confidence": "medium",
    "priority": 54
  },
  {
    "id": "tackle-jig",
    "topic": "tackle",
    "when": { "depthGt": 4, "waterGt": 10, "groups": ["predator"] },
    "text": "На глубине и бровках хищника ищите джигом: ступенчатая проводка с паузами у дна, вес груза — по глубине и ветру.",
    "confidence": "practice",
    "priority": 68
  },
  {
    "id": "tackle-winter-light",
    "topic": "tackle",
    "when": { "ice": true, "waterLt": 3 },
    "text": "В глухозимье ставьте самые мелкие мормышки и тонкую леску: рыба осторожна и берёт вяло. Мотыль — лучший выбор.",
    "confidence": "practice",
    "priority": 70
  },
  {
    "id": "tactic-move",
    "topic": "tactics",
    "when": { "waterLt": 6 },
    "text": "В холодной воде не задерживайтесь на пустой точке: смените место через 15–20 минут, если нет поклёвок.",
    "confidence": "medium",
    "priority": 58
  },
  {
    "id": "tactic-find-fish",
    "topic": "tactics",
    "when": { "cloudLt": 25, "months": [4, 5, 6, 7, 8] },
    "text": "В ясный день ищите рыбу у тени, коряг и границы травы. В переходных зонах — там, где глубина меняется, поклёвки чаще.",
    "confidence": "practice",
    "priority": 54
  },
  {
    "id": "scene-overcast-drizzle",
    "topic": "weather",
    "when": { "cloudGt": 70, "precipGt": 0.1, "precipLt": 2.5 },
    "text": "Пасмурно и небольшой дождь: рябь и мягкий свет делают рыбу смелее у берега. Мирная рыба выходит на мелководье и к траве, хищник — к границе мутной воды; следите за усилением дождя и ветра.",
    "confidence": "practice",
    "priority": 72
  },
  {
    "id": "scene-pressure-plunge",
    "topic": "weather",
    "when": { "pressureDayLt": -4, "pressureTrendLt": -1.2 },
    "text": "Резкое падение давления: перед сменой погоды рыба часто кратко активизируется. Не откладывайте выход — лучшие поклёвки обычно в первые часы падения, затем клёв стихает.",
    "confidence": "medium",
    "priority": 73
  },
  {
    "id": "scene-heat-calm",
    "topic": "weather",
    "when": { "airGt": 26, "windLt": 1.5, "months": [4, 5, 6, 7, 8] },
    "text": "Жара и штиль: на открытой воде рыба осторожна и уходит в тень. Ловите рано утром и на закате, вползайте к камышу и коряжнику, а днём ищите прохладные глубины и родники.",
    "confidence": "practice",
    "priority": 71
  },
  {
    "id": "scene-first-ice",
    "topic": "ice",
    "when": { "ice": true, "months": [10, 11] },
    "text": "Первый лёд: рыба ещё активна и подходит к берегу, к устьям ручьёв и к траве подо льдом. Начинайте с мелководных участков у берега и проверяйте лунки у перепадов глубин; выходите на лёд только после устойчивых морозов и берите с собой пешню и верёвку.",
    "confidence": "practice",
    "priority": 86
  },
  {
    "id": "scene-wind-into-shore",
    "topic": "tactics",
    "when": { "windBank": "in", "windGt": 2.5, "windLt": 7 },
    "text": "Ветер дует в ваш берег: он прибивает корм и тёплую воду к кромке. Мирная рыба держится здесь охотнее, чем на противоположном берегу; ловите у самой границы волны и мути.",
    "confidence": "practice",
    "priority": 69
  },
  {
    "id": "scene-wind-off-shore",
    "topic": "tactics",
    "when": { "windBank": "out", "windGt": 3.5 },
    "text": "Ветер дует с вашего берега: у кромки тише и прозрачнее, но корм сносит вглубь. Увеличьте дистанцию заброса и ищите рыбу на первой бровке.",
    "confidence": "medium",
    "priority": 64
  },
  {
    "id": "scene-fog",
    "topic": "weather",
    "when": { "visibilityLt": 2000 },
    "text": "Туман или густая дымка: свет мягкий, и рыба у берега менее осторожна. Работают поплавок и короткий заброс, но следите за ориентирами на воде и берегу.",
    "confidence": "medium",
    "priority": 61
  },
  {
    "id": "scene-storm",
    "topic": "weather",
    "when": { "stormProbGt": 50 },
    "text": "Высокая вероятность грозы: перед ней клёв может вспыхнуть, но при первых признаках грозы лучше переждать в укрытии подальше от воды и высоких деревьев.",
    "confidence": "practice",
    "priority": 88
  },
  {
    "id": "scene-deep-snow",
    "topic": "ice",
    "when": { "ice": true, "snowCmGt": 10 },
    "text": "На льду толстый снег: под ним темно и мало кислорода, рыба держится на меньших глубинах у родников и впадин. Ищите участки со сдутым снегом и проверяйте несколько горизонтов.",
    "confidence": "medium",
    "priority": 80
  },
  {
    "id": "scene-rain-clarity",
    "topic": "water",
    "when": { "rain24Gt": 12, "clarity": ["прозрачная", "средняя"] },
    "text": "После сильных дождей вода у берега мутнеет: хищник подходит ближе к кромке мути, а мирная рыба отходит на чистую воду и к родникам. Пробуйте более яркие и пахучие приманки.",
    "confidence": "practice",
    "priority": 68
  },
  {
    "id": "scene-regulated-drawdown",
    "topic": "water",
    "when": { "regulated": true, "level": ["падает", "низкий"] },
    "text": "Регулируемый водоём и низкий или падающий уровень: рыба отходит от берега и концентрируется на бровках, в старых руслах и у выходов из ям. Проверяйте точки, которые работали при обычном уровне.",
    "confidence": "medium",
    "priority": 67
  },
  {
    "id": "recipe-mastyrka-bream",
    "topic": "bait",
    "when": { "species": ["lesh", "gustera"], "waterGt": 12 },
    "text": "Лещу и густере в тёплой воде подайте на крючок мастырку из гороха и манки: плотный шарик держится на течении и на илистом дне, а гороховый запах собирает рыбу к точке.",
    "confidence": "practice",
    "priority": 72,
    "recipe": "bait-mastyrka"
  },
  {
    "id": "recipe-pearl-barley-roach",
    "topic": "bait",
    "when": { "species": ["plotva", "gustera", "karas-serebristy"], "seasons": ["spring", "summer", "autumn"] },
    "text": "Универсальная насадка на плотву и густеру — пареная перловка: мягкие зёрна насаживайте по 2–3 штуки, а горсть добавляйте в прикормку.",
    "confidence": "practice",
    "priority": 66,
    "recipe": "bait-pearl-barley"
  },
  {
    "id": "recipe-corn-carp",
    "topic": "bait",
    "when": { "species": ["karp", "sazan", "karas-zolotoy"], "waterGt": 15 },
    "text": "В тёплой воде карп и сазан охотно берут кукурузу: 2–3 зерна на волосяном монтаже или на крючке, а жидкость из банки добавьте в прикормку.",
    "confidence": "practice",
    "priority": 68,
    "recipe": "bait-corn"
  },
  {
    "id": "recipe-winter-maggot",
    "topic": "groundbait",
    "when": { "ice": true },
    "text": "Со льда кормите сухой смесью с мелким мотылём и крошечными порциями каждые 20–30 минут: на морозе смесь держите в закрытом контейнере во внутреннем кармане.",
    "confidence": "practice",
    "priority": 76,
    "recipe": "gb-winter-ice"
  },
  {
    "id": "recipe-garlic-crucian",
    "topic": "bait",
    "when": { "species": ["karas-serebristy", "karas-zolotoy", "lin"], "seasons": ["spring", "summer"] },
    "text": "Карасю и линю в тёплой стоячей воде предложите чесночное тесто: одного-двух зубчиков на порцию достаточно, а шарики лепите с горошину.",
    "confidence": "practice",
    "priority": 62,
    "recipe": "bait-dough-garlic"
  },
  {
    "id": "recipe-vanilla-sweet",
    "topic": "groundbait",
    "when": { "species": ["plotva", "lesh", "karas-serebristy"], "seasons": ["spring", "summer"] },
    "text": "Лёгкий сладкий акцент в прикормке — ваниль: 1–2 г ванилина на килограмм смеси, не больше, иначе запах настораживает рыбу.",
    "confidence": "practice",
    "priority": 55,
    "recipe": "add-vanilla"
  },
  {
    "id": "recipe-coriander-dark",
    "topic": "groundbait",
    "when": { "species": ["lesh", "gustera", "podust"], "seasons": ["summer", "autumn"] },
    "text": "Для тёмной лещовой смеси используйте кориандр вместе с какао и молотым жмыхом: пряность хорошо раскрывается в тёплой воде.",
    "confidence": "practice",
    "priority": 56,
    "recipe": "add-coriander"
  },
  {
    "id": "recipe-cold-sparing",
    "topic": "groundbait",
    "when": { "waterLt": 8 },
    "text": "В холодной воде кормите скупо: несколько комочков смеси с кормовым мотылём и повтор не чаще чем раз в 30–40 минут. Перекорм здесь вреднее, чем его отсутствие.",
    "confidence": "practice",
    "priority": 72,
    "recipe": "gb-cold-sparing"
  },
  {
    "id": "recipe-river-feeder",
    "topic": "groundbait",
    "when": { "flowing": true, "waterGt": 10 },
    "text": "На течении замешайте тяжёлую фидерную прикормку с глиной и жмыхом: она держится на дне 2–5 минут и создаёт кормовой след для леща и густеры.",
    "confidence": "practice",
    "priority": 65,
    "recipe": "gb-feeder-river-heavy"
  },
  {
    "id": "recipe-trout-mix",
    "topic": "groundbait",
    "when": { "species": ["forel", "forel-ruchevaya", "kumzha", "losos-atlanticheskiy"] },
    "text": "Для форели и лососёвых на холодной проточной воде подойдёт плотная белковая смесь с рыбной мукой: подбрасывайте небольшие шарики выше по течению.",
    "confidence": "medium",
    "priority": 64,
    "recipe": "gb-trout"
  },
  {
    "id": "recipe-ukleyka-dust",
    "topic": "groundbait",
    "when": { "species": ["ukleyka", "chehon"], "seasons": ["spring", "summer", "autumn"] },
    "text": "Для уклейки и чехони держите прикормку сухой и пылящей: щепотки смеси с сухим молоком и манкой бросайте чуть выше по течению и ловите вполводы.",
    "confidence": "practice",
    "priority": 58,
    "recipe": "gb-dusting-ukleyka"
  },
  {
    "id": "recipe-ground-clay",
    "topic": "groundbait",
    "when": { "flowing": true },
    "text": "На течении добавьте в прикормку глину или чистый грунт с берега этого же водоёма — шары станут тяжелее и не будут всплывать.",
    "confidence": "practice",
    "priority": 54,
    "recipe": "add-ground-clay"
  }
];
