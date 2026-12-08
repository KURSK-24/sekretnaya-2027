/* Движок бесплатного месяца по знаку. Перенесён из prognoz-klub/index.html (живой калькулятор Ольги), без правок текста */
window.MesyacDvizhok=(function(){
"use strict";
"use strict";

/* =========================================================================
   ЧАСТЬ 1 - ЭФЕМЕРИДНЫЙ ДВИЖОК (упрощённые орбитальные элементы, метод Paul
   Schlyter, epoch J2000; точность ~1 угловая минута - достаточно для
   определения знака/ретроградности на десятилетия вперёд). Никаких
   выдуманных данных - реальная небесная механика в браузере.
   ========================================================================= */
  var RAD = Math.PI/180;

  function rev(x){ x = x - Math.floor(x/360)*360; return x<0? x+360 : x; }

  // дней с 2000-01-00.0 UT (эпоха Schlyter)
  function daysSinceEpoch(date){
    var y=date.getUTCFullYear(), m=date.getUTCMonth()+1,
        d=date.getUTCDate() + (date.getUTCHours() + date.getUTCMinutes()/60)/24;
    return 367*y - Math.floor(7*(y+Math.floor((m+9)/12))/4) + Math.floor(275*m/9) + d - 730530;
  }

  function eccAnomaly(Mdeg, e){
    var M = rev(Mdeg)*RAD;
    var E = M + e*Math.sin(M)*(1+e*Math.cos(M));
    for (var i=0;i<8;i++){
      var dE = (E - e*Math.sin(E) - M) / (1 - e*Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-7) break;
    }
    return E; // радианы
  }

  // орбитальные элементы (град, град/сутки применяется через d) - Schlyter, эпоха 2000.0
  var ELEMENTS = {
    sun:     function(d){ return {N:0, i:0, w: rev(282.9404 + 4.70935e-5*d), a:1.000000, e: 0.016709 - 1.151e-9*d, M: rev(356.0470 + 0.9856002585*d)}; },
    moon:    function(d){ return {N: rev(125.1228 - 0.0529538083*d), i:5.1454, w: rev(318.0634 + 0.1643573223*d), a:60.2666, e:0.054900, M: rev(115.3654 + 13.0649929509*d)}; },
    mercury: function(d){ return {N: rev(48.3313 + 3.24587e-5*d), i: 7.0047 + 5.00e-8*d, w: rev(29.1241 + 1.01444e-5*d), a:0.387098, e:0.205635 + 5.59e-10*d, M: rev(168.6562 + 4.0923344368*d)}; },
    venus:   function(d){ return {N: rev(76.6799 + 2.46590e-5*d), i: 3.3946 + 2.75e-8*d, w: rev(54.8910 + 1.38374e-5*d), a:0.723330, e:0.006773 - 1.302e-9*d, M: rev(48.0052 + 1.6021302244*d)}; },
    mars:    function(d){ return {N: rev(49.5574 + 2.11081e-5*d), i: 1.8497 - 1.78e-8*d, w: rev(286.5016 + 2.92961e-5*d), a:1.523688, e:0.093405 + 2.516e-9*d, M: rev(18.6021 + 0.5240207766*d)}; },
    jupiter: function(d){ return {N: rev(100.4542 + 2.76854e-5*d), i: 1.3030 - 1.557e-7*d, w: rev(273.8777 + 1.64505e-5*d), a:5.20256, e:0.048498 + 4.469e-9*d, M: rev(19.8950 + 0.0830853001*d)}; },
    saturn:  function(d){ return {N: rev(113.6634 + 2.38980e-5*d), i: 2.4886 - 1.081e-7*d, w: rev(339.3939 + 2.97661e-5*d), a:9.55475, e:0.055546 - 9.499e-9*d, M: rev(316.9670 + 0.0334442282*d)}; }
  };

  function orbitalToEcliptic(el){
    var E = eccAnomaly(el.M, el.e);
    var xv = el.a*(Math.cos(E) - el.e);
    var yv = el.a*(Math.sqrt(1-el.e*el.e)*Math.sin(E));
    var v = rev(Math.atan2(yv,xv)/RAD);
    var r = Math.sqrt(xv*xv+yv*yv);
    var Nr=el.N*RAD, ir=el.i*RAD, vwr=(v+el.w)*RAD;
    var xh = r*(Math.cos(Nr)*Math.cos(vwr) - Math.sin(Nr)*Math.sin(vwr)*Math.cos(ir));
    var yh = r*(Math.sin(Nr)*Math.cos(vwr) + Math.cos(Nr)*Math.sin(vwr)*Math.cos(ir));
    var zh = r*(Math.sin(vwr)*Math.sin(ir));
    return {x:xh,y:yh,z:zh,r:r};
  }

  // геоцентрическая эклиптическая долгота (град, 0-360) планеты/Солнца/Луны на дату
  function geoLongitude(planet, date){
    var d = daysSinceEpoch(date);
    var sunEl = ELEMENTS.sun(d);
    var sunPos = orbitalToEcliptic(sunEl); // = позиция Солнца относительно Земли (i=0 у элементов Солнца)
    if (planet === 'sun') return rev(Math.atan2(sunPos.y, sunPos.x)/RAD);
    if (planet === 'moon'){
      var m = orbitalToEcliptic(ELEMENTS.moon(d));
      return rev(Math.atan2(m.y, m.x)/RAD);
    }
    var p = orbitalToEcliptic(ELEMENTS[planet](d));
    // геоцентрич. = гелиоцентрич.планеты + гелиоцентрич.Земли(= позиция Солнца от Земли)
    var xg = p.x + sunPos.x, yg = p.y + sunPos.y;
    return rev(Math.atan2(yg,xg)/RAD);
  }

  var SIGNS = ["Овен","Телец","Близнецы","Рак","Лев","Дева","Весы","Скорпион","Стрелец","Козерог","Водолей","Рыбы"];
  var SIGN_INTO = ["в Овна","в Тельца","в Близнецов","в Рака","во Льва","в Деву","в Весы","в Скорпиона","в Стрельца","в Козерога","в Водолея","в Рыб"]; // винительный "входит в Х"
  var SIGN_GEN = ["Овна","Тельца","Близнецов","Рака","Льва","Девы","Весов","Скорпиона","Стрельца","Козерога","Водолея","Рыб"]; // родительный падеж "в знаке Х"
  var SIGN_LOC = ["Овне","Тельце","Близнецах","Раке","Льве","Деве","Весах","Скорпионе","Стрельце","Козероге","Водолее","Рыбах"]; // предложный "в Х"

  function signIndex(lon){ return Math.floor(rev(lon)/30) % 12; }

  function isRetrograde(planet, date){
    var d1 = new Date(date.getTime() - 36*3600*1000);
    var d2 = new Date(date.getTime() + 36*3600*1000);
    var l1 = geoLongitude(planet, d1), l2 = geoLongitude(planet, d2);
    var delta = l2 - l1;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    return delta < 0;
  }

  // знак рождения (тропический, по календарной дате - стандартная астрологическая конвенция)
  var SUN_SIGN_RANGES = [
    [1,20,2,18,"Водолей"], [2,19,3,20,"Рыбы"], [3,21,4,19,"Овен"], [4,20,5,20,"Телец"],
    [5,21,6,20,"Близнецы"], [6,21,7,22,"Рак"], [7,23,8,22,"Лев"], [8,23,9,22,"Дева"],
    [9,23,10,22,"Весы"], [10,23,11,21,"Скорпион"], [11,22,12,21,"Стрелец"], [12,22,1,19,"Козерог"]
  ];
  function sunSignFromDate(day, month){
    for (var i=0;i<SUN_SIGN_RANGES.length;i++){
      var r = SUN_SIGN_RANGES[i];
      var afterStart = (month===r[0] && day>=r[1]) || (month>r[0] && r[0]<r[2]);
      var beforeEnd = (month===r[2] && day<=r[3]);
      if (r[0] < r[2]){
        if ((month===r[0] && day>=r[1]) || (month>r[0] && month<r[2]) || (month===r[2] && day<=r[3])) return SIGNS.indexOf(r[4]);
      } else { // диапазон через новый год (Козерог)
        if ((month===r[0] && day>=r[1]) || (month===r[2] && day<=r[3])) return SIGNS.indexOf(r[4]);
      }
    }
    return 0;
  }

  // сканирование месяца: найти дату(ы) входа планеты в новый знак и станции ретроградности
  function scanMonthEvents(planet, year, month){
    var events = []; // {day, type:'ingress'|'stationR'|'stationD', sign}
    var daysInMonth = new Date(year, month+1, 0).getDate();
    var prevSign = null, prevRetro = null;
    for (var day=1; day<=daysInMonth+1; day++){
      var dt = new Date(Date.UTC(year, month, Math.min(day,daysInMonth), 12, 0, 0));
      var lon = geoLongitude(planet, dt);
      var sg = signIndex(lon);
      var rt = isRetrograde(planet, dt);
      if (prevSign !== null && sg !== prevSign && day<=daysInMonth) events.push({day:day, type:'ingress', sign:sg});
      if (prevRetro !== null && rt !== prevRetro && day<=daysInMonth) events.push({day:day, type: rt? 'stationR':'stationD', sign:sg});
      prevSign = sg; prevRetro = rt;
    }
    return events;
  }

  // дни месяца, когда Луна образует нужный канонический аспект (0..6) к знаку userSignIdx
  function moonAspectDays(year, month, userSignIdx, wantCanonical, limit){
    var res = [];
    var daysInMonth = new Date(year, month+1, 0).getDate();
    for (var day=1; day<=daysInMonth && res.length<limit; day++){
      var dt = new Date(Date.UTC(year, month, day, 12, 0, 0));
      var lon = geoLongitude('moon', dt);
      var sg = signIndex(lon);
      var offset = (sg - userSignIdx + 12) % 12;
      var canonical = Math.min(offset, 12-offset);
      if (wantCanonical.indexOf(canonical) !== -1) res.push(day);
    }
    return res;
  }

  function canonicalOffset(signA, signB){
    var offset = (signA - signB + 12) % 12;
    return Math.min(offset, 12-offset);
  }
  function rawOffset(signA, signB){
    return (signA - signB + 12) % 12;
  }

/* =========================================================================
   ЧАСТЬ 2 - КОНТЕНТ-ДВИЖОК (шаблоны голоса Ольги: сценарий-абзац по
   реальной механике аспекта -> датированные точки -> микродействие).
   ========================================================================= */

  var MONTHS_NOM = ["январь","февраль","март","апрель","май","июнь","июль","август","сентябрь","октябрь","ноябрь","декабрь"];
  var MONTHS_GEN = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];

  var PLANET_NAME = {venus:"Венера", mars:"Марс", jupiter:"Юпитер", saturn:"Сатурн", mercury:"Меркурий"};
  var PLANET_GEN  = {venus:"Венеры", mars:"Марса", jupiter:"Юпитера", saturn:"Сатурна", mercury:"Меркурия"};
  var PLANET_DAT  = {venus:"Венере", mars:"Марсу", jupiter:"Юпитеру", saturn:"Сатурну", mercury:"Меркурию"};
  var PLANET_RETRO_DAT = {venus:"ретроградной", mars:"ретроградному", jupiter:"ретроградному", saturn:"ретроградному", mercury:"ретроградному"};

  // 0 conjunction, 1 semisextile, 2 sextile, 3 square, 4 trine, 5 quincunx, 6 opposition
  // все глаголы в настоящем времени намеренно (в прошедшем времени в русском есть род - "перешла/перешёл" -
  // а планеты бывают и мужского, и женского рода, шаблон должен работать для любой)
  // Несколько вариантов формулировки на каждый канонический тип - иначе разные
  // знаки, попавшие в один и тот же аспект, звучат слово-в-слово одинаково.
  // Выбор варианта детерминирован (hash от знака планеты + знака человека),
  // так что у конкретного человека текст стабилен между заходами, но у разных
  // людей в одном аспекте - разная формулировка.
  var CONNECTOR = {
    0: [
      function(pn,sg){ return pn+" сейчас стоит в вашем собственном знаке, в "+SIGN_LOC[sg]+" - это не фон, а прямое попадание: то, что поднимается сейчас, вы почувствуете на себе, без смягчения."; },
      function(pn,sg){ return pn+" ровно в "+SIGN_LOC[sg]+", вашем знаке - усиление в чистом виде. Всё, что обычно приглушено, сейчас звучит громче и требует прямого ответа, не отговорок."; }
    ],
    1: [
      function(pn,sg){ return pn+" сейчас в "+SIGN_LOC[sg]+" - знак, который слегка не совпадает по ритму с вашим. Ничего критичного, но привычные схемы сейчас будут спотыкаться на мелочах, и это раздражает больше, чем должно."; },
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" сбивает ваш обычный темп на полшага - не конфликт, а лёгкая рассинхронизация: то, что раньше шло само, сейчас требует чуть больше внимания к деталям."; }
    ],
    2: [
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" открывает лёгкое окно возможностей - оно не свалится само, но если сделать первый шаг, сработает быстрее, чем обычно."; },
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" идёт с вами в союзе - не громкая удача, а рабочая поддержка: то, что двигала месяцами, сейчас пойдёт чуть легче, если не затягивать."; }
    ],
    3: [
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" встаёт в квадрат к вашему знаку - это трение, и оно реальное. Именно оно и двигает: то, что стояло на месте месяцами, начнёт требовать решения именно сейчас."; },
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" давит на ваш знак под прямым углом - конфликт интересов, который до этого можно было откладывать, сейчас откладывать уже не получится."; }
    ],
    4: [
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" идёт трином к вашему знаку - поддержка приходит сама, почти без усилий. Риск ровно один - расслабиться и упустить этот момент, пока он есть."; },
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" течёт с вашим знаком в одном русле - редкий случай, когда усилие и результат совпадают почти без трения. Не проспите это окно."; }
    ],
    5: [
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" создаёт рассинхрон: логика этого месяца и ваша обычная логика тянут в разные стороны. Придётся выбирать, а не пытаться усидеть на двух стульях."; },
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" смотрит на ваш знак искоса - неудобный, кривой угол: вроде бы всё по плану, но что-то постоянно требует мелкой корректировки на ходу."; }
    ],
    6: [
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" - ровно напротив вашего знака. Это зеркало, не атака: то, что раздражает в других сейчас, стоит проверить в себе. Баланс, а не победа одной стороны."; },
      function(pn,sg){ return pn+" в "+SIGN_LOC[sg]+" тянет одеяло на себя с противоположной стороны вашего круга - придётся искать равновесие между «хочу как я» и «нужно как другому», а не продавливать своё."; }
    ]
  };
  // Солнце проходит все 12 знаков ровно за год (~1 знак в месяц) - в отличие от
  // Юпитера (~год в знаке) и Сатурна (~2.5 года в знаке), поэтому эта фраза
  // гарантированно обновляется КАЖДЫЙ месяц, даже когда медленная планета
  // сферы (Юпитер/Сатурн) стоит в том же знаке уже который месяц подряд.
  var SUN_MONTH_FLAVOR = {
    0: "Кстати, в этом месяце Солнце проходит через ваш знак - это ваш персональный старт нового годового цикла, время заявлять о себе громче обычного.",
    1: "Солнце в этом месяце идёт по касательной к вашему знаку - месяц лёгкой перестройки, без резких решений.",
    2: "Солнце в этом месяце поддерживает ваш знак - хорошее время для новых контактов и небольших смелых шагов.",
    3: "Солнце в этом месяце давит на ваш знак с напряжением - вокруг может быть больше суеты и внешнего давления, чем обычно.",
    4: "Солнце в этом месяце течёт с вашим знаком - месяц, когда многое как будто само становится проще.",
    5: "Солнце в этом месяце сбивает привычный ритм вашего знака - придётся чуть больше подстраиваться под обстоятельства.",
    6: "Солнце в этом месяце прямо напротив вашего знака - время для баланса между собой и окружающими, не тянуть одеяло на себя."
  };
  function pickConnector(canonical, offsetRaw, sphereKey){
    var variants = CONNECTOR[canonical];
    // Канонический тип (0-6) получается схлопыванием пары {k, 12-k} - у обоих
    // знаков этой пары offsetRaw имеет одинаковую чётность (сумма = 12), так
    // что хэш по чётности их не различит. Вместо этого прямо смотрим, с какой
    // стороны пары мы находимся ("плюс" или "минус"), и дальше подмешиваем
    // сферу, чтобы у одного человека разные сферы не совпадали по варианту.
    var side = (offsetRaw === canonical) ? 0 : 1;
    var seed = side + sphereKey.length;
    return variants[seed % variants.length];
  }

  var VALENCE_HARD = {0:1,3:1,5:1,6:1}; // трудные канонические типы
  var VALENCE_EASY = {1:1,2:1,4:1};

  var SPHERES = [
    { key:"money", title:"Деньги", base:"jupiter", retroClause:"mercury", sunFlavor:true,
      lead: function(hard){ return hard
        ? "В деньгах это читается прямо: искушение поддаться финансовым иллюзиям, ввязаться в то, что выглядит быстрым, а на деле не проверено."
        : "В деньгах это читается как окно: не шальные деньги с неба, а реальная возможность закрыть то, что давно откладывали."; },
      microHard: "Не подписывайте и не переводите ничего крупного в порыве - выждите сутки, перепроверьте договор и зафиксируйте только то, что уже реально ваше.",
      microEasy: "Сделайте тот звонок или тот запрос по деньгам, который откладывали - сейчас момент, когда его услышат быстрее.",
      moonAspects:[3], moonAspectsEasy:[2],
      moonTextEasy: ["Луна создаёт лёгкий момент для денег - удачный день, чтобы попросить, предложить или закрыть вопрос по оплате.", "Ещё один денежный день на подъёме - хорошо назначать встречи про деньги именно сегодня."],
      moonTextHard: ["Луна создаёт напряжение в деньгах - день, когда легко потратить на эмоциях или переоценить свои силы, лучше отложить крупные решения.", "Ещё один денежный день на пределе - не тот момент, чтобы одалживать или занимать, эмоции сейчас сильнее расчёта."]
    },
    { key:"relationships", title:"Отношения", base:"venus", retroClause:"mars",
      lead: function(hard){ return hard
        ? "В отношениях это ощущается как трение на пустом месте - конфликт из-за того, что раньше проходило мимо. Дело не в человеке напротив, а в том, что энергия месяца обостряет реакции."
        : "В отношениях это ощущается как тепло, которое приходит само - близость, разговор без напряжения, момент, когда легче услышать и услышать себя."; },
      microHard: "Отложите выяснение отношений на день, когда спадёт напряжение - сказанное сейчас запомнится дольше, чем стоит того.",
      microEasy: "Не ждите повода - напишите или предложите встречу первыми, сейчас это примут теплее обычного.",
      moonAspects:[6], moonAspectsEasy:[4],
      moonTextEasy: ["Лёгкий лунный день для отношений - разговор пройдёт мягче обычного, хорошее время для близости.", "Ещё один тёплый лунный день - подходящий момент для откровенного разговора."],
      moonTextHard: ["Напряжённый лунный день в отношениях - раздражительность выше обычного, лучше не выяснять отношения именно сегодня.", "Ещё один острый лунный день - слова сейчас звучат резче, чем вы хотите сказать, лучше промолчать и вернуться к теме позже."]
    },
    { key:"career", title:"Карьера и дело", base:"mars", retroClause:"saturn",
      lead: function(hard){ return hard
        ? "В деле это давление - планы буксуют, согласования тянутся, начальство или партнёры не торопятся с ответом. Это не значит, что идея плохая - значит, момент требует пересборки, а не отчаяния."
        : "В деле это ход вперёд - энергия, которая двигает задачи, застрявшие неделями. То, что раньше требовало трёх попыток, сейчас получится с первой."; },
      microHard: "Не давите на людей и не форсируйте запуск на этой неделе - пересмотрите план, уберите лишний шаг, вернитесь к делу через пару дней с ясной головой.",
      microEasy: "Запускайте, пишите, предлагайте - именно сейчас это дело сдвинется быстрее, чем в спокойный месяц.",
      moonAspects:[5], moonAspectsEasy:[1],
      moonTextEasy: ["Лунный день на подъёме для дела - хорошо начинать, предлагать, договариваться.", "Ещё один рабочий день в плюс - переговоры и презентации сегодня пройдут легче обычного."],
      moonTextHard: ["Лунный день с сопротивлением в делах - планы буксуют, лучше не форсировать и не давить.", "Ещё один день с трением на работе - мелкие накладки будут раздражать больше, чем они того стоят, не разрастайте конфликт."]
    },
    { key:"health", title:"Здоровье", base:"saturn", retroClause:"mars", sunFlavor:true,
      lead: function(hard){ return hard
        ? "В теле это выражается как усталость, которая не проходит от одного выходного - организм требует не рывка, а системы: сна, режима, меньше нагрузки на нервы."
        : "В теле это выражается как ресурс, который наконец начинает восстанавливаться - если дать себе движение и воздух, а не только отдых лёжа."; },
      microHard: "Сократите нагрузку на эту неделю сознательно - выберите сон и режим вместо ещё одной задачи, тело сейчас не обмануть.",
      microEasy: "Добавьте одну спокойную физическую практику в эти дни - прогулку, растяжку, бассейн - тело сейчас откликается быстро.",
      moonAspects:[3], moonAspectsEasy:[0],
      moonTextEasy: ["Лёгкий день для тела - хорошо для мягкой активности и восстановления.", "Ещё один день с ресурсом - тело сегодня откликается быстрее обычного, хороший момент для практики."],
      moonTextHard: ["День, когда тело чувствует всё острее обычного - усталость и раздражительность заметнее, дайте себе паузу.", "Ещё один день на пределе - нервная система работает на повышенных оборотах, снизьте темп сознательно."]
    }
  ];

  // Ретроградность САМОЙ планеты сферы меняет смысл месяца: раньше она
  // попадала только в подпись, а текст и микродействие оставались «на старт»
  var BASE_RETRO = {
    money: {
      clause: " Важно: Юпитер в этом месяце ретрограден. Деньги скорее придут из старых источников и незакрытых дел, чем из новых, а большие финансовые рывки сейчас лучше не затевать.",
      micro: "Вместо нового источника дохода вернитесь к старым: кто вам должен, какие предложения вы не довели до конца, какие счета давно не выставлены."
    },
    relationships: {
      clause: " Важно: Венера в этом месяце идёт ретроградно. В отношениях это время возвращений и пересмотра - может напомнить о себе человек из прошлого, всплыть старая обида или давний разговор. Начинать новое и рвать сгоряча сейчас не стоит, а вот понять, чего вы на самом деле хотите, - самое время.",
      micro: "Не принимайте резких решений в отношениях и не возвращайтесь к прошлому на эмоциях - запишите, что всплывает, и вернитесь к этому, когда Венера пойдёт прямо."
    },
    career: {
      clause: " Важно: Марс в этом месяце ретрограден. В деле всплывают старые проекты и незакрытые договорённости, а новые запуски буксуют сильнее обычного.",
      micro: "Не запускайте новое и не форсируйте - доведите до конца то, что уже начато, и разберите отложенные задачи."
    },
    health: {
      clause: " Важно: Сатурн в этом месяце ретрограден. Тело напоминает о старом - о режиме, который вы забросили, и о том, что давно стоило проверить.",
      micro: "Вернитесь к тому, что телу уже помогало раньше - режиму, врачу, привычной практике, - вместо новой радикальной программы."
    }
  };

  var RETRO_CLAUSE = {
    mercury: " Добавьте к этому - Меркурий в этом месяце ретрограден: любые договорённости, переводы и обещания перепроверяйте дважды, прежде чем на них полагаться.",
    mars: " И ещё - Марс в этом месяце ретрограден: старые конфликты и старые проекты имеют шанс всплыть заново, но начинать что-то принципиально новое сейчас не время.",
    saturn: " И ещё - Сатурн в этом месяце ретрограден: это время пересмотра обязательств и договорённостей, а не время брать новые."
  };


  function ordAspectWord(day, monthGen){ return day + " " + monthGen; }

  function buildSphere(sphere, userSignIdx, year, month){
    var refDate = new Date(Date.UTC(year, month, 15, 12,0,0));
    var lon = geoLongitude(sphere.base, refDate);
    var baseSign = signIndex(lon);
    var canonical = canonicalOffset(baseSign, userSignIdx);
    var offsetRaw = rawOffset(baseSign, userSignIdx);
    var hard = !!VALENCE_HARD[canonical];
    var planetName = PLANET_NAME[sphere.base];

    var scenario = pickConnector(canonical, offsetRaw, sphere.key)(planetName, baseSign) + " " + sphere.lead(hard);

    var baseRetro = isRetrograde(sphere.base, refDate);
    if (baseRetro && BASE_RETRO[sphere.key]){
      scenario += BASE_RETRO[sphere.key].clause;
    }
    if (sphere.retroClause && isRetrograde(sphere.retroClause, refDate)){
      scenario += RETRO_CLAUSE[sphere.retroClause];
    }
    if (sphere.sunFlavor){
      var sunSign = signIndex(geoLongitude('sun', refDate));
      var sunCanonical = canonicalOffset(sunSign, userSignIdx);
      scenario += " " + SUN_MONTH_FLAVOR[sunCanonical];
    }

    // датированные точки: сначала реальный ingress/станция базовой планеты в этом месяце, потом дни Луны
    var planetDated = [];
    var baseEvents = scanMonthEvents(sphere.base, year, month);
    baseEvents.forEach(function(ev){
      if (ev.type==='ingress'){
        planetDated.push({day:ev.day, text: planetName+" входит "+SIGN_INTO[ev.sign]+" - тон сферы на остаток месяца меняется, обратите внимание на день перехода."});
      } else if (ev.type==='stationR'){
        planetDated.push({day:ev.day, text: planetName+" останавливается и уходит в ретроград - день, когда стоит зафиксировать текущее положение дел, а не начинать новое."});
      } else if (ev.type==='stationD'){
        planetDated.push({day:ev.day, text: planetName+" выходит из ретроградности и идёт вперёд - хороший день, чтобы возобновить то, что стояло на паузе."});
      }
    });
    // Смешиваем лёгкие и напряжённые дни внутри одной сферы - даже если общий
    // заголовок сферы "месяц работает на тебя", в деньгах/здоровье/карьере
    // всё равно бывают отдельные дни, где стоит притормозить, и наоборот.
    var easyDays = moonAspectDays(year, month, userSignIdx, sphere.moonAspectsEasy || [], 2);
    var hardDays = moonAspectDays(year, month, userSignIdx, sphere.moonAspects || [], 2);
    var easyPts = easyDays.map(function(day, idx){ return {day:day, text: sphere.moonTextEasy[idx % sphere.moonTextEasy.length]}; });
    var hardPts = hardDays.map(function(day, idx){ return {day:day, text: sphere.moonTextHard[idx % sphere.moonTextHard.length]}; });
    // не больше 3 точек. Реальные события планеты (смена знака, разворот) идут
    // первыми и не вырезаются ради лунных дней - это главные даты месяца.
    // Оставшиеся места добирают лунные дни, по возможности один лёгкий и один
    // напряжённый, а не только одна сторона
    var dated = planetDated.slice(0,3);
    var room = 3 - dated.length;
    var moonPicked = [];
    if (room >= 2 && easyPts.length && hardPts.length){ moonPicked.push(easyPts[0], hardPts[0]); }
    easyPts.concat(hardPts).sort(function(a,b){ return a.day-b.day; }).forEach(function(p){
      if (moonPicked.length < room && moonPicked.indexOf(p) === -1) moonPicked.push(p);
    });
    dated = dated.concat(moonPicked.slice(0, room));
    dated.sort(function(a,b){ return a.day-b.day; });
    if (dated.length===0){
      dated.push({day:15, text: planetName+" весь месяц остаётся в "+SIGN_LOC[baseSign]+" без резких переходов - ровный фон, без скачков."});
    }

    var micro = hard ? sphere.microHard : sphere.microEasy;
    if (baseRetro && BASE_RETRO[sphere.key]) micro = BASE_RETRO[sphere.key].micro;

    return {
      key: sphere.key, title: sphere.title, planetName: planetName, sign: SIGNS[baseSign],
      eyebrow: "по " + PLANET_DAT[sphere.base] + (baseRetro? " ("+PLANET_RETRO_DAT[sphere.base]+")":"") + " в " + SIGN_LOC[baseSign],
      headline: (baseRetro && BASE_RETRO[sphere.key]) ? (sphere.title+": месяц пересмотра")
        : hard ? (sphere.title+": месяц требует внимания") : (sphere.title+": месяц работает на вас"),
      scenario: scenario, dated: dated, micro: micro, hard: hard
    };
  }

  function monthGenName(month){ return MONTHS_GEN[month]; }

  return {SIGNS:SIGNS,sunSignFromDate:sunSignFromDate,SPHERES:SPHERES,buildSphere:buildSphere,MONTHS_NOM:MONTHS_NOM,MONTHS_GEN:MONTHS_GEN};
})();
