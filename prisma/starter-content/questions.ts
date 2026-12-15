import type { StarterQuestion } from "./types.ts";

/**
 * Original starter questions. Numbering groups them by kind so an editor can find one fast:
 *   101–199 language multiple choice      401–499 literature multiple choice
 *   201–299 language short response       501–599 literature short response
 *   301–399 language written tasks        601–699 literature written tasks
 *   701–799 argumentative writing (part 3 of the mock exams)
 * Short-response points match the exam slot each question fills (see exams.ts).
 */
const language = "BULGARIAN_LANGUAGE";
const literature = "LITERATURE";

const languageMultipleChoice: readonly StarterQuestion[] = [
  {
    number: 101, kind: "multiple-choice", subject: language, topicSlugs: ["palen-i-kratak-chlen"],
    prompt: "В кое изречение няма грешка при членуването?",
    options: [
      "Председателя на комисията обяви резултатите.",
      "Видях учителят на площада.",
      "Писателят подписа книгата си.",
      "Докладът на секретарят беше кратък.",
    ],
    correctIndex: 2,
    explanation: "„Писателят“ е подлог, затова е с пълен член. В другите изречения: „председателят“ е подлог и трябва пълен член; „учителя“ е допълнение, а „секретаря“ е след предлог — и двете изискват кратък член.",
  },
  {
    number: 102, kind: "multiple-choice", subject: language, topicSlugs: ["palen-i-kratak-chlen"],
    prompt: "В кое изречение е допусната грешка при членуването?",
    options: [
      "Зрителят аплодира актьора.",
      "Директора благодари на учениците.",
      "Отговорът беше ясен.",
      "Подадох молбата на секретаря.",
    ],
    correctIndex: 1,
    explanation: "„Директорът“ е подлог (той благодари), затова трябва пълен член: „Директорът благодари на учениците.“",
  },
  {
    number: 103, kind: "multiple-choice", subject: language, topicSlugs: ["slyato-poluslyato-razdelno"],
    prompt: "В кой ред всички думи са написани правилно?",
    options: [
      "най красив, непосредствено, вагон-ресторант",
      "по-малко, полу-годие, министър-председател",
      "полуостров, неотдавна, по-добре",
      "пет годишен, двуетажен, северозапад",
    ],
    correctIndex: 2,
    explanation: "„Полуостров“ и „неотдавна“ се пишат слято, а „по-добре“ — полуслято. Грешни са „най красив“ (правилно: най-красив), „полу-годие“ (полугодие) и „пет годишен“ (петгодишен).",
  },
  {
    number: 104, kind: "multiple-choice", subject: language, topicSlugs: ["slyato-poluslyato-razdelno"],
    prompt: "Коя дума е написана правилно?",
    options: ["полу-готов", "полу готов", "пол готов", "полуготов"],
    correctIndex: 3,
    explanation: "Думите с първа част „полу-“ се пишат слято: полуготов, полуостров, полугодие.",
  },
  {
    number: 105, kind: "multiple-choice", subject: language, topicSlugs: ["slyato-poluslyato-razdelno"],
    prompt: "В кое изречение отрицателната частица е написана правилно?",
    options: [
      "Той незнаеше отговора.",
      "Той не знаеше отговора.",
      "Тя нехаресва зимата.",
      "Те непомнят адреса.",
    ],
    correctIndex: 1,
    explanation: "Частицата „не“ се пише разделно от глаголите: не знаеше, не харесва, не помнят. Слято се пишат само глаголи, които не се употребяват без „не“, например „нехая“.",
  },
  {
    number: 106, kind: "multiple-choice", subject: language, topicSlugs: ["glasni-i-saglasni"],
    prompt: "В кой ред има правописна грешка?",
    options: [
      "сладкиш, гладка, редки",
      "отсечен, обществен, бързо",
      "разпределение, разказ, расказвач",
      "изток, исторически, безкраен",
    ],
    correctIndex: 2,
    explanation: "Правилно е „разказвач“: представката „раз-“ запазва „з“ и пред беззвучна съгласна (разказ, разказвач).",
  },
  {
    number: 107, kind: "multiple-choice", subject: language, topicSlugs: ["glasni-i-saglasni"],
    prompt: "Коя дума е написана правилно?",
    options: ["ябалка", "сватба", "мъшки", "отпатък"],
    correctIndex: 1,
    explanation: "„Сватба“ се проверява със „сват“. Правилно е още: ябълка, мъжки (мъж), отпадък (отпадам).",
  },
  {
    number: 108, kind: "multiple-choice", subject: language, topicSlugs: ["zapetaya-v-slozhnoto-izrechenie"],
    prompt: "В кое изречение е допусната пунктуационна грешка?",
    options: [
      "Когато се стъмни, ще запалим огъня.",
      "Знам, че ще дойдеш.",
      "Книгата която ми подари е интересна.",
      "Тя пееше, а той свиреше на китара.",
    ],
    correctIndex: 2,
    explanation: "Подчиненото изречение „която ми подари“ е вмъкнато в главното и трябва да се огради със запетаи от двете страни: „Книгата, която ми подари, е интересна.“",
  },
  {
    number: 109, kind: "multiple-choice", subject: language, topicSlugs: ["zapetaya-v-slozhnoto-izrechenie"],
    prompt: "В кое изречение запетаите са поставени правилно?",
    options: [
      "Слънцето изгря, и птиците запяха.",
      "Исках да остана, но трябваше да тръгна.",
      "Той каза, че, ще закъснее.",
      "Вървяхме бързо защото, валеше.",
    ],
    correctIndex: 1,
    explanation: "Пред противопоставителния съюз „но“ се поставя запетая. Пред единичния съюз „и“ запетая не се поставя, след „че“ не се поставя запетая, а запетаята в последното изречение трябва да е пред „защото“.",
  },
  {
    number: 110, kind: "multiple-choice", subject: language, topicSlugs: ["zapetaya-pri-obosobeni-chasti"],
    prompt: "В кое изречение обособената част е отделена правилно?",
    options: [
      "Уморен от пътя той, веднага заспа.",
      "Уморен, от пътя той веднага заспа.",
      "Уморен от пътя, той веднага заспа.",
      "Уморен от пътя той веднага, заспа.",
    ],
    correctIndex: 2,
    explanation: "Обособеното определение „уморен от пътя“ стои пред личното местоимение „той“ и се отделя от него със запетая.",
  },
  {
    number: 111, kind: "multiple-choice", subject: language, topicSlugs: ["zapetaya-pri-obosobeni-chasti"],
    prompt: "В кое изречение има пунктуационна грешка?",
    options: [
      "Мария, ела за малко!",
      "Пловдив, един от най-старите градове в Европа, привлича много туристи.",
      "Учителят ни, господин Петров, обяви теста.",
      "Децата, играеха в двора.",
    ],
    correctIndex: 3,
    explanation: "Между подлога и сказуемото не се поставя запетая: „Децата играеха в двора.“ В другите изречения правилно са отделени обръщение и обособени приложения.",
  },
  {
    number: 112, kind: "multiple-choice", subject: language, topicSlugs: ["leksikalni-normi"],
    prompt: "В кое изречение има плеоназъм (излишно повторение на значение)?",
    options: [
      "Гостите пристигнаха навреме.",
      "Срещата ще започне в 10 часа.",
      "Той се върна у дома.",
      "Той се върна обратно у дома.",
    ],
    correctIndex: 3,
    explanation: "Глаголът „върна се“ вече означава движение обратно, затова „обратно“ е излишно.",
  },
  {
    number: 113, kind: "multiple-choice", subject: language, topicSlugs: ["leksikalni-normi"],
    prompt: "В кое изречение е допусната лексикална грешка?",
    options: [
      "Ефектът от лечението се видя след седмица.",
      "Изпълнението ѝ беше ефектно.",
      "Тя носеше ефективна вечерна рокля.",
      "Новото лекарство се оказа ефективно.",
    ],
    correctIndex: 2,
    explanation: "„Ефективен“ означава „който дава резултат“, а „ефектен“ — „впечатляващ“. За роклята трябва „ефектна“.",
  },
  {
    number: 114, kind: "multiple-choice", subject: language, topicSlugs: ["leksikalni-normi"],
    prompt: "В кое изречение има неправилно употребена дума?",
    options: [
      "Купих си абонат за градския транспорт.",
      "Всеки абонат получава сметка в края на месеца.",
      "Абонаментът изтича в края на годината.",
      "Поднових абонамента си за списанието.",
    ],
    correctIndex: 0,
    explanation: "„Абонат“ е човекът, който ползва услугата, а „абонамент“ — правото да я ползваш. Правилно е „Купих си абонамент (карта) за градския транспорт.“",
  },
  {
    number: 115, kind: "multiple-choice", subject: language, topicSlugs: ["gramatichni-normi"],
    prompt: "Кое изречение е граматически правилно?",
    options: [
      "На кой даде книгата?",
      "Кого ще поканиш на рождения си ден?",
      "Човекът, който срещнах вчера, е лекар.",
      "С кой отиде на кино?",
    ],
    correctIndex: 1,
    explanation: "„Кого“ е форма за допълнение и се употребява и след предлог. Правилно е още: „На кого даде книгата?“, „Човекът, когото срещнах“, „С кого отиде“.",
  },
  {
    number: 116, kind: "multiple-choice", subject: language, topicSlugs: ["gramatichni-normi"],
    prompt: "Кое словосъчетание е правилно?",
    options: ["два столове", "двама стола", "два стола", "две столове"],
    correctIndex: 2,
    explanation: "Съществителните от мъжки род, които не назовават лица, след числително приемат бройна форма: два стола.",
  },
  {
    number: 117, kind: "multiple-choice", subject: language, topicSlugs: ["gramatichni-normi"],
    prompt: "Кое изречение е съставено според книжовната норма?",
    options: [
      "На срещата присъстваха петима депутата.",
      "На срещата присъстваше петима депутати.",
      "На срещата присъстваше петима депутата.",
      "На срещата присъстваха петима депутати.",
    ],
    correctIndex: 3,
    explanation: "Съществителните за лица от мъжки род след мъжколично числително са в множествено число („петима депутати“), а сказуемото се съгласува в множествено число („присъстваха“).",
  },
  {
    number: 118, kind: "multiple-choice", subject: language, topicSlugs: ["gramatichni-normi"],
    prompt: "Кое изречение е правилно по отношение на съгласуването?",
    options: [
      "Ти и аз ще отидете заедно.",
      "Ти и аз ще отидем заедно.",
      "Ти и аз ще отидат заедно.",
      "Ти и аз ще отиде заедно.",
    ],
    correctIndex: 1,
    explanation: "Когато сред подлозите има „аз“, сказуемото е в първо лице множествено число: „Ти и аз ще отидем.“",
  },
  {
    number: 119, kind: "multiple-choice", subject: language, topicSlugs: ["funktsionalni-stilove"],
    prompt: "Към кой функционален стил принадлежи молба до директора на училището?",
    options: ["научен", "официално-делови", "публицистичен", "разговорен"],
    correctIndex: 1,
    explanation: "Молбата е документ с адресат, устойчива форма и точно изложено искане — признаци на официално-деловия стил.",
  },
  {
    number: 120, kind: "multiple-choice", subject: language, topicSlugs: ["funktsionalni-stilove"],
    prompt: "Кое е характерно за научния стил?",
    options: [
      "образност, тропи и многозначност",
      "емоционални обръщения и разговорни думи",
      "точност, термини и логическа последователност",
      "призиви и оценки по актуални събития",
    ],
    correctIndex: 2,
    explanation: "Научният стил се стреми към точност: използва термини, определения и логически подредени доказателства.",
  },
  {
    number: 121, kind: "multiple-choice", subject: language, topicSlugs: ["analiz-na-hudozhestven-tekst"],
    prompt: "Кое художествено средство е изразът „златни ръце“, казан за умел майстор?",
    options: ["сравнение", "хипербола", "метафора", "ономатопея"],
    correctIndex: 2,
    explanation: "Значението „ценен, изкусен“ се пренася по сходство, без сравнителна дума — това е метафора.",
  },
  {
    number: 122, kind: "multiple-choice", subject: language, topicSlugs: ["analiz-na-hudozhestven-tekst"],
    prompt: "Кое художествено средство съдържа изразът „бял като сняг“?",
    options: ["сравнение", "метафора", "олицетворение", "метонимия"],
    correctIndex: 0,
    explanation: "Двата предмета са съпоставени чрез сравнителната дума „като“ — това е сравнение.",
  },
  {
    number: 123, kind: "multiple-choice", subject: language, topicSlugs: ["analiz-na-hudozhestven-tekst"],
    prompt: "В кой израз има олицетворение?",
    options: [
      "тих като мишка",
      "хиляди пъти съм ти казвал",
      "вятърът пее",
      "морето е огледало",
    ],
    correctIndex: 2,
    explanation: "На вятъра е приписано човешко действие — да пее. Останалите изрази са сравнение, хипербола и метафора.",
  },
  {
    number: 124, kind: "multiple-choice", subject: language, topicSlugs: ["argumentativen-tekst"],
    prompt: "Кое твърдение за есето е вярно?",
    options: [
      "Есето задължително преразказва сюжета на художествена творба.",
      "Есето представя лична позиция по проблем и я обосновава с разсъждения и примери.",
      "Есето не съдържа теза.",
      "Есето е официален документ с устойчива форма.",
    ],
    correctIndex: 1,
    explanation: "Есето е аргументативен текст: авторът формулира позиция (теза) и я подкрепя с размисли и примери.",
  },
];

const languageShortResponse: readonly StarterQuestion[] = [
  {
    number: 201, kind: "short-response", subject: language, topicSlugs: ["palen-i-kratak-chlen"], maximumPoints: 2,
    prompt: "Запишете правилната форма на думата в скобите: (ученик) ___ отговори уверено.",
    acceptedAnswers: ["ученикът"],
    explanation: "Думата е подлог, затова е с пълен член: „Ученикът отговори уверено.“",
  },
  {
    number: 202, kind: "short-response", subject: language, topicSlugs: ["palen-i-kratak-chlen"], maximumPoints: 2,
    prompt: "Запишете правилната форма на думата в скобите: Подадох документите на (директор) ___.",
    acceptedAnswers: ["директора"],
    explanation: "След предлог се пише кратък член: „на директора“.",
  },
  {
    number: 203, kind: "short-response", subject: language, topicSlugs: ["slyato-poluslyato-razdelno"], maximumPoints: 2,
    prompt: "Запишете правилно думата, образувана от „пол“ и „час“.",
    acceptedAnswers: ["полчас"],
    explanation: "„Пол“ пред съгласна се пише слято: полчас.",
  },
  {
    number: 204, kind: "short-response", subject: language, topicSlugs: ["slyato-poluslyato-razdelno"], maximumPoints: 2,
    prompt: "Запишете правилно думата, образувана от „пол“ и „ябълка“.",
    acceptedAnswers: ["пол-ябълка"],
    explanation: "„Пол“ пред гласна се пише полуслято (с дефис): пол-ябълка.",
  },
  {
    number: 205, kind: "short-response", subject: language, topicSlugs: ["glasni-i-saglasni"], maximumPoints: 2,
    prompt: "Открийте сгрешената дума и я запишете правилно: Обштината обяви нов конкурс.",
    acceptedAnswers: ["общината"],
    explanation: "Правилно е „общината“ — звукосъчетанието „шт“ се пише с буквата „щ“.",
  },
  {
    number: 206, kind: "short-response", subject: language, topicSlugs: ["gramatichni-normi"], maximumPoints: 2,
    prompt: "Запишете правилната форма на местоимението в скобите: С (кой) ___ разговаря вчера?",
    acceptedAnswers: ["кого"],
    explanation: "След предлог се употребява формата за допълнение: „С кого разговаря?“",
  },
  {
    number: 207, kind: "short-response", subject: language, topicSlugs: ["zapetaya-v-slozhnoto-izrechenie"], maximumPoints: 3,
    prompt: "Колко запетаи липсват в изречението? Запишете отговора с цифра.\nКогато влязох в стаята видях че всички ме чакат.",
    acceptedAnswers: ["2", "две"],
    explanation: "„Когато влязох в стаята, видях, че всички ме чакат.“ Подчиненото „когато влязох в стаята“ се отделя от главното, а пред „че“ започва второ подчинено изречение.",
  },
  {
    number: 208, kind: "short-response", subject: language, topicSlugs: ["zapetaya-v-slozhnoto-izrechenie"], maximumPoints: 3,
    prompt: "Колко запетаи липсват в изречението? Запишете отговора с цифра.\nАко искаш ще ти помогна но трябва да ми кажеш навреме.",
    acceptedAnswers: ["2", "две"],
    explanation: "„Ако искаш, ще ти помогна, но трябва да ми кажеш навреме.“ Подчиненото „ако искаш“ се отделя, а пред противопоставителния съюз „но“ се поставя запетая.",
  },
  {
    number: 209, kind: "short-response", subject: language, topicSlugs: ["leksikalni-normi"], maximumPoints: 2,
    prompt: "Запишете думата, която е излишна в израза „свободна вакансия“.",
    acceptedAnswers: ["свободна"],
    explanation: "„Вакансия“ означава свободно работно място, затова „свободна“ е излишно повторение (плеоназъм).",
  },
  {
    number: 210, kind: "short-response", subject: language, topicSlugs: ["leksikalni-normi"], maximumPoints: 2,
    prompt: "Запишете с една дума антоним на „оптимист“.",
    acceptedAnswers: ["песимист"],
    explanation: "Оптимистът вижда доброто и вярва в успеха, а песимистът очаква лошото.",
  },
  {
    number: 211, kind: "short-response", subject: language, topicSlugs: ["leksikalni-normi"], maximumPoints: 2,
    prompt: "Запишете чуждицата от изречението, която може да се замени с „краен срок“:\nПредадох проекта преди дедлайна.",
    acceptedAnswers: ["дедлайна", "дедлайн"],
    explanation: "„Дедлайн“ е заемка от английски; в книжовна реч е за предпочитане „краен срок“.",
  },
  {
    number: 212, kind: "short-response", subject: language, topicSlugs: ["palen-i-kratak-chlen"], maximumPoints: 2,
    prompt: "Запишете правилната форма на думата в скобите: (път) ___ до върха беше дълъг.",
    acceptedAnswers: ["пътят"],
    explanation: "Думата е подлог, затова е с пълен член: „Пътят беше дълъг.“",
  },
  {
    number: 213, kind: "short-response", subject: language, topicSlugs: ["gramatichni-normi"], maximumPoints: 2,
    prompt: "Запишете правилната форма на думата в скобите: Купих два (молив) ___.",
    acceptedAnswers: ["молива"],
    explanation: "След числително съществителното от мъжки род, което не назовава лице, приема бройна форма: два молива.",
  },
  {
    number: 214, kind: "short-response", subject: language, topicSlugs: ["gramatichni-normi"], maximumPoints: 2,
    prompt: "Запишете числителното с думи в правилната форма: В залата влязоха (3) ___ мъже.",
    acceptedAnswers: ["трима"],
    explanation: "За лица от мъжки род се използва мъжколично числително: трима мъже.",
  },
  {
    number: 215, kind: "short-response", subject: language, topicSlugs: ["gramatichni-normi"], maximumPoints: 2,
    prompt: "Запишете правилната форма на местоимението в скобите: Това е приятелят, на (който) ___ дадох книгата.",
    acceptedAnswers: ["когото"],
    explanation: "След предлог се употребява формата за допълнение: „на когото“.",
  },
  {
    number: 216, kind: "short-response", subject: language, topicSlugs: ["glasni-i-saglasni"], maximumPoints: 2,
    prompt: "Запишете правилно думата, като поставите „с“ или „з“ на мястото на празното място: и_пълнение.",
    acceptedAnswers: ["изпълнение"],
    explanation: "Представката „из-“ запазва „з“ и пред беззвучна съгласна: изпълнение.",
  },
  {
    number: 217, kind: "short-response", subject: language, topicSlugs: ["slyato-poluslyato-razdelno"], maximumPoints: 2,
    prompt: "Запишете правилно сравнителната степен на прилагателното „красив“.",
    acceptedAnswers: ["по-красив"],
    explanation: "Сравнителната степен се образува с „по-“, което се пише полуслято: по-красив.",
  },
  {
    number: 218, kind: "short-response", subject: language, topicSlugs: ["zapetaya-v-slozhnoto-izrechenie"], maximumPoints: 3,
    prompt: "Колко запетаи липсват в изречението? Запишете отговора с цифра.\nМомичето което седеше до прозореца се усмихна на учителя който влезе.",
    acceptedAnswers: ["3", "три"],
    explanation: "„Момичето, което седеше до прозореца, се усмихна на учителя, който влезе.“ Първото подчинено е вмъкнато и се огражда с две запетаи, а второто се отделя с една.",
  },
  {
    number: 219, kind: "short-response", subject: language, topicSlugs: ["zapetaya-pri-obosobeni-chasti"], maximumPoints: 3,
    prompt: "Колко запетаи липсват в изречението? Запишете отговора с цифра.\nПетър моят съсед е лекар но рядко е вкъщи.",
    acceptedAnswers: ["3", "три"],
    explanation: "„Петър, моят съсед, е лекар, но рядко е вкъщи.“ Обособеното приложение се огражда с две запетаи, а пред „но“ се поставя още една.",
  },
  {
    number: 220, kind: "short-response", subject: language, topicSlugs: ["leksikalni-normi"], maximumPoints: 2,
    prompt: "Запишете думата, която е излишна в израза „първа премиера“.",
    acceptedAnswers: ["първа"],
    explanation: "„Премиера“ е първото представяне, затова „първа“ е излишно повторение (плеоназъм).",
  },
  {
    number: 221, kind: "short-response", subject: language, topicSlugs: ["leksikalni-normi"], maximumPoints: 2,
    prompt: "Запишете с една българска дума синоним на „перманентен“.",
    acceptedAnswers: ["постоянен", "траен", "непрекъснат"],
    explanation: "„Перманентен“ означава постоянен, непрекъснат, траен.",
  },
  {
    number: 222, kind: "short-response", subject: language, topicSlugs: ["leksikalni-normi"], maximumPoints: 2,
    prompt: "Запишете с една българска дума съответствие на чуждицата „ивент“.",
    acceptedAnswers: ["събитие", "мероприятие"],
    explanation: "„Ивент“ е излишна заемка от английски; на български се казва „събитие“ или „мероприятие“.",
  },
  {
    number: 223, kind: "short-response", subject: language, topicSlugs: ["zapetaya-v-slozhnoto-izrechenie"], maximumPoints: 2,
    prompt: "Колко запетаи липсват в изречението? Запишете отговора с цифра.\nДъждът спря и децата излязоха навън.",
    acceptedAnswers: ["0", "нула", "няма"],
    explanation: "Пред единичния съединителен съюз „и“ запетая не се поставя, затова не липсва нито една.",
  },
  {
    number: 224, kind: "short-response", subject: language, topicSlugs: ["slyato-poluslyato-razdelno"], maximumPoints: 2,
    prompt: "Запишете правилно наречието, образувано от „сред“ и „нощ“.",
    acceptedAnswers: ["среднощ"],
    explanation: "Наречието се пише слято: среднощ.",
  },
];

const shortTextRubric = [
  { id: "thesis", description: "Ясно е формулирана позиция по поставения въпрос.", indicativePoints: 2 },
  { id: "argument", description: "Позицията е подкрепена с поне един уместен аргумент или пример.", indicativePoints: 2 },
  { id: "language", description: "Текстът е до пет изречения, свързан е и няма езикови, правописни и пунктуационни грешки.", indicativePoints: 2 },
] as const;

const languageWritten: readonly StarterQuestion[] = [
  {
    number: 301, kind: "written", type: "EXTENDED_RESPONSE", subject: language, topicSlugs: ["argumentativen-tekst"],
    prompt: "Напишете аргументативен текст от три до пет изречения, в който изразите и обосновете позиция по въпроса: Трябва ли учениците да използват мобилни телефони в час?",
    referenceGuidance: "Добрият отговор започва с ясна теза (например „Телефонът може да помага в учението, ако се използва по указание на учителя“), подкрепя я с поне един аргумент и пример и завършва с кратък извод. Проверете дали текстът не надхвърля пет изречения и дали няма правописни и пунктуационни грешки. Насоките за точките са ориентировъчни: официалните критерии за тази задача не са публикувани.",
    rubric: shortTextRubric,
  },
  {
    number: 302, kind: "written", type: "EXTENDED_RESPONSE", subject: language, topicSlugs: ["argumentativen-tekst"],
    prompt: "Напишете аргументативен текст от три до пет изречения, в който изразите и обосновете позиция по въпроса: По-ценно ли е да четем книги, отколкото да гледаме филми по тях?",
    referenceGuidance: "Формулирайте ясна позиция и я подкрепете с поне един конкретен аргумент — например за въображението, което развива четенето, или за достъпността на филма. Може да признаете и обратната гледна точка, но изводът трябва да потвърждава тезата. Проверете обема и езиковата правилност. Насоките за точките са ориентировъчни: официалните критерии за тази задача не са публикувани.",
    rubric: shortTextRubric,
  },
];

const literatureMultipleChoice: readonly StarterQuestion[] = [
  {
    number: 401, kind: "multiple-choice", subject: literature, topicSlugs: ["zhivotat-i-smartta"], workSlugs: ["hadzhi-dimitar"],
    prompt: "Кой е авторът на „Хаджи Димитър“?",
    options: ["Иван Вазов", "Христо Ботев", "Пейо Яворов", "Христо Смирненски"],
    correctIndex: 1,
    explanation: "„Хаджи Димитър“ е стихотворение на Христо Ботев.",
  },
  {
    number: 402, kind: "multiple-choice", subject: literature, topicSlugs: ["zhivotat-i-smartta"], workSlugs: ["hadzhi-dimitar"],
    prompt: "Как е изобразен героят в „Хаджи Димитър“?",
    options: [
      "като пленник в турски затвор",
      "като смъртно ранен юнак на Балкана",
      "като стар войвода, който разказва за младостта си",
      "като изгнаник в Румъния",
    ],
    correctIndex: 1,
    explanation: "Хаджи Димитър лежи смъртно ранен на Балкана, а природата и митичните същества се грижат за него.",
  },
  {
    number: 403, kind: "multiple-choice", subject: literature, topicSlugs: ["vyarata-i-nadezhdata"], workSlugs: ["moyata-molitva"],
    prompt: "Към кого е отправена молитвата в „Моята молитва“ на Христо Ботев?",
    options: [
      "към бога на църквата, който учи на търпение",
      "към майката на лирическия говорител",
      "към бога на разума, който живее в човека",
      "към Васил Левски",
    ],
    correctIndex: 2,
    explanation: "Лирическият говорител отхвърля бога, който проповядва покорство, и се обръща към бога на разума в самия човек.",
  },
  {
    number: 404, kind: "multiple-choice", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["pod-igoto"],
    prompt: "В кой град се развива действието на „Под игото“?",
    options: ["Копривщица", "Бяла черква", "Панагюрище", "Калофер"],
    correctIndex: 1,
    explanation: "Действието се развива в Бяла черква — художествен образ на родния град на Вазов, Сопот.",
  },
  {
    number: 405, kind: "multiple-choice", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["pod-igoto"],
    prompt: "Какво е истинското име на Бойчо Огнянов от „Под игото“?",
    options: ["Марко Иванов", "Кириак Стефчов", "Иван Кралича", "Соколов"],
    correctIndex: 2,
    explanation: "Бойчо Огнянов е избягалият от затвора Иван Кралича, който пристига в Бяла черква под ново име.",
  },
  {
    number: 406, kind: "multiple-choice", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["epopeya-na-zabravenite"],
    prompt: "Коя творба е част от цикъла „Епопея на забравените“?",
    options: ["„Хаджи Димитър“", "„Левски“", "„Зимни вечери“", "„Потомка“"],
    correctIndex: 1,
    explanation: "Одата „Левски“ открива цикъла „Епопея на забравените“ на Иван Вазов.",
  },
  {
    number: 407, kind: "multiple-choice", subject: literature, topicSlugs: ["rodnoto-i-chuzhdoto"], workSlugs: ["bay-ganyo"],
    prompt: "Какво представлява книгата „Бай Ганьо“ на Алеко Константинов?",
    options: [
      "роман в писма",
      "цикъл от фейлетони и разкази с общ герой",
      "поема в осем песни",
      "драма в три действия",
    ],
    correctIndex: 1,
    explanation: "„Бай Ганьо“ се състои от отделни фейлетони и разкази, обединени от образа на главния герой.",
  },
  {
    number: 408, kind: "multiple-choice", subject: literature, topicSlugs: ["izborat-i-razdvoenieto"], workSlugs: ["dve-dushi"],
    prompt: "Кой е основният конфликт в стихотворението „Две души“ на Пейо Яворов?",
    options: [
      "между героя и чуждия завоевател",
      "между града и селото",
      "вътрешното раздвоение на лирическия говорител",
      "между двама влюбени",
    ],
    correctIndex: 2,
    explanation: "Стихотворението изразява вътрешна борба между две противоположни начала в душата на лирическия говорител.",
  },
  {
    number: 409, kind: "multiple-choice", subject: literature, topicSlugs: ["obshtestvoto-i-vlastta"], workSlugs: ["andreshko"],
    prompt: "Как постъпва Андрешко със съдия-изпълнителя в разказа на Елин Пелин?",
    options: [
      "предава го на селяните",
      "оставя го в блатото",
      "откарва го в града",
      "помага му да опише имуществото",
    ],
    correctIndex: 1,
    explanation: "За да защити бедния си съселянин, Андрешко отклонява каруцата към блатото и изоставя там чиновника.",
  },
  {
    number: 410, kind: "multiple-choice", subject: literature, topicSlugs: ["lyubovta"], workSlugs: ["shibil"],
    prompt: "От кой сборник на Йордан Йовков е разказът „Шибил“?",
    options: ["„Последна радост“", "„Старопланински легенди“", "„Вечери в Антимовския хан“", "„Женско сърце“"],
    correctIndex: 1,
    explanation: "„Шибил“ е част от сборника „Старопланински легенди“.",
  },
  {
    number: 411, kind: "multiple-choice", subject: literature, topicSlugs: ["trudat-i-tvorchestvoto"], workSlugs: ["pismo", "vyara"],
    prompt: "В коя стихосбирка са включени стихотворенията „Писмо“ и „Вяра“ на Никола Вапцаров?",
    options: ["„Безсъници“", "„Вечната и святата“", "„Моторни песни“", "„Да бъде ден!“"],
    correctIndex: 2,
    explanation: "Двете стихотворения са от единствената стихосбирка на Вапцаров — „Моторни песни“.",
  },
  {
    number: 412, kind: "multiple-choice", subject: literature, topicSlugs: ["zhivotat-i-smartta"], workSlugs: ["obesvaneto-na-vasil-levski"],
    prompt: "Към кого се обръща лирическият говорител в „Обесването на Васил Левски“?",
    options: [
      "към самия Левски",
      "към родината, назована „майко“",
      "към Бога",
      "към четниците",
    ],
    correctIndex: 1,
    explanation: "Стихотворението започва с обръщение към родината, наречена „майко“, която оплаква обесения Левски.",
  },
  {
    number: 413, kind: "multiple-choice", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["pod-igoto"],
    prompt: "Какво изобразява главата „Пиянство на един народ“ от „Под игото“?",
    options: [
      "сватбено веселие в Бяла черква",
      "всеобщото въодушевление при подготовката на въстанието",
      "разгрома на въстанието",
      "пира в чест на турския бей",
    ],
    correctIndex: 1,
    explanation: "„Пиянството“ е метафора за всеобщия порив, обхванал хората в подготовката на Априлското въстание.",
  },
  {
    number: 414, kind: "multiple-choice", subject: literature, topicSlugs: ["trudat-i-tvorchestvoto"],
    prompt: "В кой литературен кръг участват Пенчо Славейков и Пейо Яворов?",
    options: ["„Стрелец“", "„Мисъл“", "„Хиперион“", "„Златорог“"],
    correctIndex: 1,
    explanation: "Кръгът „Мисъл“ е създаден около едноименното списание на д-р Кръстьо Кръстев; в него участват Пенчо Славейков, Пейо Яворов и Петко Тодоров.",
  },
  {
    number: 415, kind: "multiple-choice", subject: literature, topicSlugs: ["rodnoto-i-chuzhdoto"], workSlugs: ["zatochenitsi"],
    prompt: "Какво изобразява стихотворението „Заточеници“ на Пейо Яворов?",
    options: [
      "завръщането на героя в родния дом",
      "болката на изгнаниците, които напускат родината",
      "бунт срещу властта в града",
      "любовна среща край морето",
    ],
    correctIndex: 1,
    explanation: "Изгнаниците отплават от родния бряг; пейзажът изразява мъката им от раздялата с родината.",
  },
  {
    number: 416, kind: "multiple-choice", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["da-se-zavarnesh-v-bashtinata-kashta"],
    prompt: "Кой е авторът на стихотворението „Да се завърнеш в бащината къща“?",
    options: ["Димчо Дебелянов", "Пейо Яворов", "Атанас Далчев", "Иван Вазов"],
    correctIndex: 0,
    explanation: "Стихотворението е на Димчо Дебелянов.",
  },
  {
    number: 417, kind: "multiple-choice", subject: literature, topicSlugs: ["vyarata-i-nadezhdata"], workSlugs: ["po-zhitsata"],
    prompt: "Какво се надява да види болната дъщеря на Нанко в разказа „По жицата“?",
    options: ["бяла лястовица", "златен елен", "бял кон", "изгрева над Балкана"],
    correctIndex: 0,
    explanation: "Момичето вярва, че ще оздравее, ако види бяла лястовица — символ на чудото и надеждата.",
  },
  {
    number: 418, kind: "multiple-choice", subject: literature, topicSlugs: ["obshtestvoto-i-vlastta"], workSlugs: ["prikazka-za-stalbata"],
    prompt: "Какво внушава финалът на „Приказка за стълбата“ на Христо Смирненски?",
    options: [
      "че бедните винаги побеждават",
      "че властта променя човека и той забравя откъде е тръгнал",
      "че дяволът е победен от доброто",
      "че героят се връща при братята си",
    ],
    correctIndex: 1,
    explanation: "Изкачил се на върха, младежът вече не чува стоновете на онези долу и отрича своя произход — властта го е променила.",
  },
  {
    number: 419, kind: "multiple-choice", subject: literature, topicSlugs: ["obshtestvoto-i-vlastta"], workSlugs: ["zimni-vecheri"],
    prompt: "Какво изобразява цикълът „Зимни вечери“ на Христо Смирненски?",
    options: [
      "празничния живот в центъра на града",
      "мизерията и страданието в бедните покрайнини на града",
      "красотата на зимната природа в планината",
      "детските игри в снега",
    ],
    correctIndex: 1,
    explanation: "Лирическият говорител наблюдава мизерията, болестите и самотата на хората в бедните градски покрайнини.",
  },
  {
    number: 420, kind: "multiple-choice", subject: literature, topicSlugs: ["izborat-i-razdvoenieto"], workSlugs: ["tyutyun"],
    prompt: "Кой герой от романа „Тютюн“ се издига до върха на тютюневия монопол „Никотиана“?",
    options: ["Павел Морев", "Стефан Морев", "Борис Морев", "Костов"],
    correctIndex: 2,
    explanation: "Борис Морев е амбициозният млад човек, който жертва любовта и човечността си заради властта и богатството.",
  },
  {
    number: 421, kind: "multiple-choice", subject: literature, topicSlugs: ["rodnoto-i-chuzhdoto"], workSlugs: ["zhelezniyat-svetilnik"],
    prompt: "В кой град се развива действието на „Железният светилник“ на Димитър Талев?",
    options: ["Охрид", "Преспа", "Търново", "Пловдив"],
    correctIndex: 1,
    explanation: "Романът проследява живота на рода Глаушеви в Преспа.",
  },
  {
    number: 422, kind: "multiple-choice", subject: literature, topicSlugs: ["rodnoto-i-chuzhdoto"], workSlugs: ["potomka"],
    prompt: "Чрез какво се самоопределя лирическата героиня в „Потомка“ на Елисавета Багряна?",
    options: [
      "чрез смирението и покорството",
      "чрез свободолюбивия дух, наследен от предците",
      "чрез богатството на рода си",
      "чрез религиозната си вяра",
    ],
    correctIndex: 1,
    explanation: "Героинята открива в себе си буйната, свободолюбива кръв на предците и утвърждава правото си на волност.",
  },
  {
    number: 423, kind: "multiple-choice", subject: literature, topicSlugs: ["prirodata"], workSlugs: ["noev-kovcheg"],
    prompt: "Кой е авторът на „Ноев ковчег“?",
    options: ["Ивайло Петров", "Йордан Радичков", "Елин Пелин", "Димитър Димов"],
    correctIndex: 1,
    explanation: "„Ноев ковчег“ е творба на Йордан Радичков.",
  },
  {
    number: 424, kind: "multiple-choice", subject: literature, topicSlugs: ["lyubovta"], workSlugs: ["predi-da-se-rodya-i-sled-tova"],
    prompt: "Кой е авторът на повестта „Преди да се родя и след това“?",
    options: ["Йордан Радичков", "Елин Пелин", "Ивайло Петров", "Йордан Йовков"],
    correctIndex: 2,
    explanation: "Повестта е на Ивайло Петров.",
  },
  {
    number: 425, kind: "multiple-choice", subject: literature, topicSlugs: ["obshtestvoto-i-vlastta"], workSlugs: ["tyutyun"],
    prompt: "Кое от изброените произведения е роман?",
    options: ["„Андрешко“", "„Тютюн“", "„Две души“", "„Зимни вечери“"],
    correctIndex: 1,
    explanation: "„Тютюн“ на Димитър Димов е роман. „Андрешко“ е разказ, „Две души“ — стихотворение, а „Зимни вечери“ — цикъл стихотворения.",
  },
  {
    number: 426, kind: "multiple-choice", subject: literature, topicSlugs: ["vyarata-i-nadezhdata"], workSlugs: ["vyara"],
    prompt: "Коя е основната ценност в стихотворението „Вяра“ на Никола Вапцаров?",
    options: [
      "богатството",
      "вярата в бъдещето и любовта към живота",
      "славата",
      "отмъщението",
    ],
    correctIndex: 1,
    explanation: "Лирическият говорител е готов да се лиши от много неща, но не и от вярата си в бъдещето и в живота.",
  },
  {
    number: 427, kind: "multiple-choice", subject: literature, topicSlugs: ["lyubovta"], workSlugs: ["albena"],
    prompt: "Кой е съпругът на Албена в едноименния разказ на Йордан Йовков?",
    options: ["Нягул", "Куцар", "Шибил", "Нанко"],
    correctIndex: 1,
    explanation: "Мъжът на Албена е Куцар, чиято смърт разтърсва селото.",
  },
  {
    number: 428, kind: "multiple-choice", subject: literature, topicSlugs: ["rodnoto-i-chuzhdoto"], workSlugs: ["geratsite"],
    prompt: "Коя е основната тема на повестта „Гераците“ на Елин Пелин?",
    options: [
      "разпадът на патриархалния род",
      "борбата срещу османската власт",
      "любовта между двама млади от различни села",
      "животът на интелигенцията в града",
    ],
    correctIndex: 0,
    explanation: "Повестта показва как алчността и отчуждението разрушават задружния род на дядо Йордан Герака.",
  },
  {
    number: 429, kind: "multiple-choice", subject: literature, topicSlugs: ["trudat-i-tvorchestvoto"], workSlugs: ["cis-moll"],
    prompt: "На кой композитор е посветена поемата „Cis moll“ на Пенчо Славейков?",
    options: ["Моцарт", "Бах", "Бетовен", "Шопен"],
    correctIndex: 2,
    explanation: "Поемата изобразява Бетовен в момента, когато губи слуха си, и неговата воля да твори.",
  },
  {
    number: 430, kind: "multiple-choice", subject: literature, topicSlugs: ["prirodata"], workSlugs: ["hadzhi-dimitar"],
    prompt: "Каква е ролята на природата в „Хаджи Димитър“?",
    options: [
      "тя е враждебна на героя",
      "тя е безразлична към съдбата му",
      "тя е съпричастна на героя и се грижи за него",
      "тя е само декор без смислова роля",
    ],
    correctIndex: 2,
    explanation: "Орелът, вълкът и самодивите се грижат за ранения юнак — природата е съпричастна на подвига му.",
  },
  {
    number: 431, kind: "multiple-choice", subject: literature, topicSlugs: ["prirodata"], workSlugs: ["stihiya"],
    prompt: "На какво се оприличава лирическата героиня в стихотворението „Стихия“ на Елисавета Багряна?",
    options: [
      "на затворена в клетка птица",
      "на природна стихия, която никой не може да спре",
      "на тиха планинска река",
      "на старо дърво",
    ],
    correctIndex: 1,
    explanation: "Чрез образа на стихията героинята утвърждава своя свободен и неудържим дух.",
  },
];

const literatureShortResponse: readonly StarterQuestion[] = [
  {
    number: 501, kind: "short-response", subject: literature, topicSlugs: ["rodnoto-i-chuzhdoto"], workSlugs: ["bay-ganyo"], maximumPoints: 2,
    prompt: "Запишете фамилията на автора на „Бай Ганьо“.",
    acceptedAnswers: ["Константинов", "Алеко Константинов"],
    explanation: "„Бай Ганьо“ е написан от Алеко Константинов.",
  },
  {
    number: 502, kind: "short-response", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["pod-igoto"], maximumPoints: 2,
    prompt: "Запишете името на града, в който се развива действието на „Под игото“.",
    acceptedAnswers: ["Бяла черква"],
    explanation: "Действието на романа се развива в Бяла черква.",
  },
  {
    number: 503, kind: "short-response", subject: literature, topicSlugs: ["obshtestvoto-i-vlastta"], workSlugs: ["tyutyun"], maximumPoints: 2,
    prompt: "Запишете името на тютюневата компания в романа „Тютюн“.",
    acceptedAnswers: ["Никотиана"],
    explanation: "Компанията се казва „Никотиана“.",
  },
  {
    number: 504, kind: "short-response", subject: literature, topicSlugs: ["obshtestvoto-i-vlastta"], workSlugs: ["andreshko"], maximumPoints: 3,
    prompt: "Запишете името на героя на Елин Пелин, който изоставя съдия-изпълнителя в блатото.",
    acceptedAnswers: ["Андрешко"],
    explanation: "Това е каруцарят Андрешко от едноименния разказ.",
  },
  {
    number: 505, kind: "short-response", subject: literature, topicSlugs: ["izborat-i-razdvoenieto"], workSlugs: ["dve-dushi", "zatochenitsi"], maximumPoints: 3,
    prompt: "Запишете фамилията (литературното име) на поета, автор на „Две души“ и „Заточеници“.",
    acceptedAnswers: ["Яворов", "Пейо Яворов"],
    explanation: "Двете стихотворения са на Пейо Яворов.",
  },
  {
    number: 506, kind: "short-response", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["zhelezniyat-svetilnik"], maximumPoints: 2,
    prompt: "Запишете името на града, в който се развива действието на „Железният светилник“.",
    acceptedAnswers: ["Преспа"],
    explanation: "Романът проследява живота на рода Глаушеви в Преспа.",
  },
  {
    number: 507, kind: "short-response", subject: literature, topicSlugs: ["vyarata-i-nadezhdata"], workSlugs: ["pismo", "vyara"], maximumPoints: 2,
    prompt: "Запишете фамилията на поета, автор на стихосбирката „Моторни песни“.",
    acceptedAnswers: ["Вапцаров", "Никола Вапцаров"],
    explanation: "„Моторни песни“ е стихосбирката на Никола Вапцаров.",
  },
  {
    number: 508, kind: "short-response", subject: literature, topicSlugs: ["lyubovta"], workSlugs: ["albena"], maximumPoints: 2,
    prompt: "Запишете името на героинята от разказ на Йордан Йовков, чийто съпруг Куцар е убит.",
    acceptedAnswers: ["Албена"],
    explanation: "Това е Албена от едноименния разказ.",
  },
  {
    number: 509, kind: "short-response", subject: literature, topicSlugs: ["trudat-i-tvorchestvoto"], workSlugs: ["cis-moll"], maximumPoints: 3,
    prompt: "Запишете името на композитора, на когото е посветена поемата „Cis moll“.",
    acceptedAnswers: ["Бетовен", "Лудвиг ван Бетовен"],
    explanation: "Поемата на Пенчо Славейков е посветена на Бетовен.",
  },
  {
    number: 510, kind: "short-response", subject: literature, topicSlugs: ["zhivotat-i-smartta"], workSlugs: ["obesvaneto-na-vasil-levski"], maximumPoints: 3,
    prompt: "Запишете фамилията на поета, автор на „Обесването на Васил Левски“.",
    acceptedAnswers: ["Ботев", "Христо Ботев"],
    explanation: "Стихотворението е на Христо Ботев.",
  },
  {
    number: 511, kind: "short-response", subject: literature, topicSlugs: ["lyubovta"], workSlugs: ["shibil"], maximumPoints: 2,
    prompt: "Запишете името на хайдутина от разказ на Йордан Йовков, който се влюбва в Радка.",
    acceptedAnswers: ["Шибил"],
    explanation: "Това е Шибил от едноименния разказ в „Старопланински легенди“.",
  },
  {
    number: 512, kind: "short-response", subject: literature, topicSlugs: ["izborat-i-razdvoenieto"], workSlugs: ["tyutyun"], maximumPoints: 2,
    prompt: "Запишете името на героя от „Тютюн“, който жертва любовта си към Ирина заради кариерата.",
    acceptedAnswers: ["Борис Морев", "Борис"],
    explanation: "Това е Борис Морев.",
  },
  {
    number: 513, kind: "short-response", subject: literature, topicSlugs: ["prirodata"], workSlugs: ["noev-kovcheg"], maximumPoints: 2,
    prompt: "Запишете фамилията на автора на „Ноев ковчег“.",
    acceptedAnswers: ["Радичков", "Йордан Радичков"],
    explanation: "„Ноев ковчег“ е творба на Йордан Радичков.",
  },
];

const literatureWritten: readonly StarterQuestion[] = [
  {
    number: 601, kind: "written", type: "EXTENDED_RESPONSE", subject: literature, topicSlugs: ["minaloto-i-pametta"], workSlugs: ["da-se-zavarnesh-v-bashtinata-kashta"],
    prompt: "Напишете текст от три до пет изречения, в който тълкувате какво символизира бащината къща в стихотворението „Да се завърнеш в бащината къща“ на Димчо Дебелянов.",
    referenceGuidance: "Добрият отговор посочва, че бащината къща е символ на детството, хармонията и изгубената чистота, и обяснява, че завръщането остава копнеж, а не реалност. Подкрепете тълкуването с наблюдение върху текста (например контраста между светлия дом и умората на скитника). Проверете обема и езиковата правилност. Насоките за точките са ориентировъчни: официалните критерии за тази задача не са публикувани.",
    rubric: shortTextRubric,
  },
  {
    number: 602, kind: "written", type: "EXTENDED_RESPONSE", subject: literature, topicSlugs: ["obshtestvoto-i-vlastta"], workSlugs: ["prikazka-za-stalbata"],
    prompt: "Напишете текст от три до пет изречения, в който тълкувате значението на финала на „Приказка за стълбата“ на Христо Смирненски.",
    referenceGuidance: "Добрият отговор обяснява, че във финала героят, изкачил се на върха, вече не помни произхода си и не чува страданието на онези долу, и тълкува това като внушение за отчуждаващата сила на властта. Свържете тълкуването с образа на стълбата или на дявола. Проверете обема и езиковата правилност. Насоките за точките са ориентировъчни: официалните критерии за тази задача не са публикувани.",
    rubric: shortTextRubric,
  },
];

const essayRubric = [
  { id: "thesis", description: "Тезата е ясна, отговаря на темата и се поддържа последователно.", indicativePoints: 8 },
  { id: "argument", description: "Аргументите са уместни и подкрепени с примери или наблюдения върху текста.", indicativePoints: 10 },
  { id: "structure", description: "Текстът има увод, изложение и заключение; мислите са логически свързани.", indicativePoints: 4 },
  { id: "language", description: "Текстът е езиково, правописно и пунктуационно правилен и е до четири страници.", indicativePoints: 8 },
] as const;

const argumentativeWriting: readonly StarterQuestion[] = [
  {
    number: 701, kind: "written", type: "ARGUMENTATIVE_WRITING", subject: literature, topicSlugs: ["zhivotat-i-smartta", "minaloto-i-pametta"], workSlugs: ["hadzhi-dimitar"],
    prompt: "Изберете ЕДНА от двете теми и напишете аргументативен текст в обем до четири страници.\n\nТема 1 (интерпретативно съчинение): Свободата и безсмъртието в „Хаджи Димитър“ на Христо Ботев.\n\nТема 2 (есе): Паметта за миналото — опора или тежест?",
    referenceGuidance: "Интерпретативно съчинение: формулирайте теза за това как смъртта за свобода се превръща в безсмъртие; аргументирайте я с наблюдения върху образа на героя, съпричастната природа и противопоставянето между Балкана и света долу; не преразказвайте. Есе: заявете ясна позиция, разгледайте поне два аргумента с примери от литературата и живота и стигнете до обобщаващ извод. И за двете теми проверете композицията и езиковата правилност. Точките по критерии са ориентировъчни: официалните критерии за оценяване не са публикувани.",
    rubric: essayRubric,
  },
  {
    number: 702, kind: "written", type: "ARGUMENTATIVE_WRITING", subject: literature, topicSlugs: ["vyarata-i-nadezhdata", "izborat-i-razdvoenieto"], workSlugs: ["vyara"],
    prompt: "Изберете ЕДНА от двете теми и напишете аргументативен текст в обем до четири страници.\n\nТема 1 (интерпретативно съчинение): Вярата като смисъл на живота в стихотворението „Вяра“ на Никола Вапцаров.\n\nТема 2 (есе): Може ли човек да остане верен на себе си, когато всички около него се променят?",
    referenceGuidance: "Интерпретативно съчинение: формулирайте теза за вярата като най-ценното притежание на лирическия говорител; аргументирайте я с наблюдения върху противопоставянето между лишенията и любовта към живота и върху разговорния тон на творбата. Есе: заявете ясна позиция, разгледайте поне два аргумента с примери от литературата и живота и стигнете до обобщаващ извод. И за двете теми проверете композицията и езиковата правилност. Точките по критерии са ориентировъчни: официалните критерии за оценяване не са публикувани.",
    rubric: essayRubric,
  },
];

export const starterQuestions: readonly StarterQuestion[] = [
  ...languageMultipleChoice,
  ...languageShortResponse,
  ...languageWritten,
  ...literatureMultipleChoice,
  ...literatureShortResponse,
  ...literatureWritten,
  ...argumentativeWriting,
];
