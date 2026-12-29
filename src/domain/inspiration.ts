import {fonts,sizes,type VisionItem} from './vision'

function luminance(rgb:number){
  function linear(byte:number){
    const c=byte/255
    return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4
  }
  return 0.2126*linear(rgb>>16)+0.7152*linear((rgb>>8)&255)+0.0722*linear(rgb&255)
}
const hex=(rgb:number)=>'#'+rgb.toString(16).padStart(6,'0')

export function randomQuoteStyle(previous?:string,random=Math.random){
  const color=()=>Math.floor(random()*0x1000000)
  const pick=<T,>(values:readonly T[])=>values[Math.floor(random()*values.length)]
  let paper=color()
  if(hex(paper)===previous)paper^=0xffffff
  const background=luminance(paper)+0.05
  // Bound retries even for midtones with very few accessible foregrounds.
  let ink=background>=0.225?0:0xffffff
  for(let i=0;i<32;i++){
    const candidate=color()
    const ratio=(luminance(candidate)+0.05)/background
    if(Math.max(ratio,1/ratio)>=4.5){ink=candidate;break}
  }
  return {paper:hex(paper),ink:hex(ink),font:pick(fonts),size:pick(sizes),
    align:pick(['left','center','right'] as const),bold:random()<0.5,italic:random()<0.5}
}

export function quoteCard(body:string,style:ReturnType<typeof randomQuoteStyle>,id:string):VisionItem{
  return {id,kind:'quote',body,title:'',description:'',alt:'',goalId:'',category:'',...style}
}

export const topics=['growthTopic','motivationTopic','disciplineTopic','confidenceTopic','balanceTopic','dreamTopic','mindfulTopic','courageTopic','gratitudeTopic']
const catalog=[
`Growth happens in the choices nobody sees.|Růst se odehrává v rozhodnutích, která nikdo nevidí.
Leave a little room to change your mind.|Nech si prostor změnit názor.
Let a question lead today's walk.|Vydej se dnes na procházku s otázkou.
Learn one thing your younger self needed.|Nauč se něco, co ti kdysi chybělo.
Keep the lesson and revise the plan.|Poučení si nech a plán uprav.
Let your first attempt be a teacher.|Ať tě první pokus něco naučí.
Give a new skill ten quiet minutes.|Věnuj nové dovednosti deset klidných minut.
Make room for the person you are becoming.|Udělej prostor člověku, kterým se stáváš.
Curiosity makes a good traveling companion.|Zvědavost je dobrá společnice na cestách.
Trade a familiar answer for a better question.|Vyměň známou odpověď za lepší otázku.
Write down what feels easier now.|Zapiš si, co ti teď jde snáz.
Try the slow way once.|Zkus to jednou pomalu.
Let your notes show how far you have come.|Vrať se k zápiskům a všimni si svého pokroku.
A second draft can go in a new direction.|Druhá verze se může vydat jiným směrem.
Practice changing one assumption.|Zkus přehodnotit jeden předpoklad.
Choose a book that changes your questions.|Vyber si knihu, která změní tvé otázky.
Notice where effort has become ease.|Všimni si, kde se námaha změnila v lehkost.`,
`Give your future a little time today.|Věnuj dnes trochu času své budoucnosti.
Start with the part that sparks your interest.|Začni tím, co tě zaujalo.
Let today's small win set tomorrow's pace.|Ať dnešní malý úspěch udá zítřejší tempo.
Take one step while the idea is warm.|Udělej první krok, dokud je nápad čerstvý.
Put your reason somewhere you can see it.|Dej si svůj důvod na viditelné místo.
An open notebook is a good beginning.|Otevřený zápisník je dobrý začátek.
Pick a task that fits this hour.|Vyber úkol, který se vejde do téhle hodiny.
Let a little progress invite more.|Nech malý pokrok přilákat další.
Give the next five minutes a purpose.|Dej příštím pěti minutám smysl.
A fresh start fits inside an ordinary Tuesday.|Začít znovu se dá i v obyčejné úterý.
Make the first move easy to repeat.|Usnadni si opakování prvního kroku.
A tiny finish can unlock a big start.|Malý dokončený úkol může otevřít velký začátek.
Name one reason to begin again.|Najdi jeden důvod začít znovu.
Turn a spare moment into a first attempt.|Využij volnou chvíli k prvnímu pokusu.
Today has room for one good idea.|Dnes je místo pro jeden dobrý nápad.
Set a timer and surprise yourself.|Nastav si časovač a překvap se.
Find the part you would do for joy.|Najdi část, kterou bys dělal pro radost.`,
`Make a promise small enough to keep.|Slib si něco, co zvládneš dodržet.
Put tomorrow's tools within reach tonight.|Připrav si večer věci na zítřek.
Give your habit a place on the calendar.|Najdi svému návyku místo v kalendáři.
Practice showing up on quiet days.|Zkus vytrvat i v obyčejných dnech.
One skipped day leaves tomorrow open.|Po jednom vynechaném dni je tu zítřek.
Finish the line before opening another page.|Dopiš řádek, než otočíš stránku.
Choose a rhythm you can keep in winter.|Zvol si rytmus, který udržíš i v zimě.
Leave a clear next step on your desk.|Nech si na stole jasný další krok.
Keep the hour you set aside for yourself.|Dodrž hodinu vyhrazenou pro sebe.
Return to the plan after the interruption.|Po vyrušení se vrať k plánu.
Begin before the day fills up.|Začni, než se den zaplní.
Make progress easy to count.|Usnadni si měření pokroku.
Give each repetition your attention.|Věnuj pozornost každému opakování.
Decide once and prepare for the week.|Rozhodni se jednou a připrav se na týden.
A short routine travels well.|Krátkou rutinu si vezmeš i na cesty.
Protect the first ten minutes.|Chraň si prvních deset minut.
Set the pace for a month of practice.|Nastav si tempo na celý měsíc tréninku.`,
`Trust the skills you have already earned.|Věř dovednostem, které už máš.
Let your voice take up its share of the room.|Dej svému hlasu prostor.
Save a record of your small victories.|Zaznamenávej si malá vítězství.
Your opinion deserves a second look.|Tvůj názor stojí za pozornost.
Read your own work with a friend's kindness.|Čti svou práci s laskavostí přítele.
Confidence can begin with a quiet yes.|Sebedůvěra může začít tichým ano.
Take credit for the practice behind the result.|Oceň vlastní úsilí za výsledkem.
Let experience answer one doubt.|Nech zkušenost odpovědět na jednu pochybnost.
You can learn the rest along the way.|Zbytek se můžeš naučit cestou.
Stand by one choice you made today.|Stůj si za jedním dnešním rozhodnutím.
Remember a hard thing you can do now.|Vzpomeň si, co těžkého už dnes zvládneš.
Give your own idea a fair trial.|Dej svému nápadu poctivou šanci.
Let your pace be your own.|Drž se svého tempa.
You have permission to ask for time.|Můžeš si říct o čas.
Offer yourself a useful word of encouragement.|Povzbuď se slovy, která ti pomáhají.
Choose a goal that feels like yours.|Zvol si cíl, ve kterém se poznáváš.
Your first answer can be a question.|Tvou první odpovědí může být otázka.`,
`Leave breathing space between appointments.|Nech si mezi schůzkami čas na vydechnutí.
Give rest a place in your plans.|Zařaď odpočinek do svých plánů.
Walk at the speed of a conversation.|Jdi tempem, při kterém si můžeš povídat.
A quiet evening counts as time well spent.|Klidný večer je dobře využitý čas.
Make a little room for daylight.|Udělej si chvíli na denní světlo.
Plan a pause before you need one.|Naplánuj si pauzu s předstihem.
Save some energy for what you love.|Nech si trochu energie na to, co miluješ.
Let the day have a gentle ending.|Dopřej dni klidný závěr.
Choose one thing to leave for tomorrow.|Vyber jednu věc, kterou necháš na zítřek.
Leave a blank square on the calendar.|Nech v kalendáři jedno volné políčko.
A slow morning can still go somewhere.|I pomalé ráno může někam vést.
Make time for movement you enjoy.|Udělej si čas na pohyb, který tě baví.
Find a comfortable rhythm for today.|Najdi si příjemný rytmus pro dnešek.
Let a walk separate work from home.|Odděl práci od domova procházkou.
Put your phone down for the first sip.|Na první doušek odlož telefon.
A free afternoon is a plan too.|I volné odpoledne je plán.
Choose a softer landing for a busy week.|Zakonči rušný týden v klidu.`,
`Draw the view from your future window.|Nakresli výhled ze svého budoucího okna.
Give a distant dream a date to explore.|Urči si den, kdy prozkoumáš vzdálený sen.
Imagine an ordinary day in your dream life.|Představ si obyčejný den svého vysněného života.
Make a sketch of the next chapter.|Načrtni si další kapitolu.
Give one wish a working title.|Dej jednomu přání pracovní název.
Let your plans include a little wonder.|Nech v plánech místo pro úžas.
Which horizon keeps calling you back?|Který obzor tě stále láká?
Write a postcard from a possible future.|Napiš pohlednici z možné budoucnosti.
Small steps today. A wider horizon tomorrow.|Dnes malé kroky. Zítra širší obzor.
Choose a destination worth the detours.|Vyber si místo, které stojí i za okliky.
Give your dream a first experiment.|Vyzkoušej svůj sen v malém.
Picture the feeling behind the goal.|Představ si pocit, který za cílem hledáš.
Let the map change as you travel.|Dovol mapě měnit se cestou.
Start a list of places that make you curious.|Sepiš místa, která v tobě budí zvědavost.
A new direction can start on a familiar street.|Nový směr může začít ve známé ulici.
Build a little of tomorrow into today.|Přenes kousek zítřka do dneška.
Leave space on the page for a bigger idea.|Nech na stránce místo pro větší nápad.`,
`Notice the light where you are sitting.|Všimni si světla tam, kde sedíš.
Listen for the quietest sound nearby.|Zaposlouchej se do nejtiššího zvuku v okolí.
Give this moment your whole attention.|Věnuj této chvíli plnou pozornost.
Find three colors in the view ahead.|Najdi před sebou tři barvy.
Let the next breath take its time.|Dopřej dalšímu nádechu čas.
Feel the ground beneath both feet.|Vnímej zem pod oběma nohama.
Watch a shadow change shape.|Sleduj, jak stín mění tvar.
Take a moment before answering.|Než odpovíš, dopřej si chvíli.
Taste the first bite slowly.|Vychutnej si první sousto pomalu.
Find one detail you missed yesterday.|Najdi detail, který ti včera unikl.
Let one thought pass without following it.|Nech jednu myšlenku jen tak projít.
Notice the space between two sounds.|Vnímej prostor mezi dvěma zvuky.
Give a familiar street a fresh look.|Podívej se na známou ulici novýma očima.
See how the sky has changed.|Všimni si, jak se změnila obloha.
Listen to the end of the sentence.|Poslouchej až do konce věty.
Let a quiet minute be enough.|Dovol si minutu ticha.
Come back to the task in your hands.|Vrať se k tomu, co máš právě v rukou.`,
`Take the smallest brave step available.|Udělej nejmenší odvážný krok, který můžeš.
Say the first honest sentence.|Řekni první upřímnou větu.
Ask the question you keep rehearsing.|Polož otázku, kterou si pořád nacvičuješ.
Let someone see the unfinished draft.|Ukaž někomu rozpracovaný návrh.
Risk being a beginner again.|Odvaž se být znovu začátečníkem.
You can change direction and keep your progress.|Můžeš změnit směr a zachovat si pokrok.
Open the door a little wider.|Otevři dveře o kousek víc.
Begin the conversation you wish existed.|Začni rozhovor, který ti chybí.
Try one thing before deciding it is impossible.|Než něco označíš za nemožné, zkus to.
A clear no can protect a meaningful yes.|Jasné ne může ochránit důležité ano.
Let courage be quiet today.|Dnes může být odvaha tichá.
Ask for help with the hardest part.|Řekni si o pomoc s nejtěžší částí.
Make the call you have been putting off.|Vyřiď hovor, který odkládáš.
Choose a challenge just beyond familiar ground.|Zkus výzvu kousek za hranicí známého.
Share the idea while it can still change.|Poděl se o nápad, dokud se ještě může měnit.
Give uncertainty a seat and keep moving.|Nech nejistotu přisednout a pokračuj.
A second try is a brave decision.|Druhý pokus je odvážné rozhodnutí.`,
`Name one kindness you noticed today.|Pojmenuj jednu laskavost, které sis dnes všiml.
Thank someone for a detail they remembered.|Poděkuj někomu za detail, který si zapamatoval.
Collect a small memory from today.|Uchovej si drobnou vzpomínku na dnešek.
Notice what made this morning easier.|Všimni si, co ti dnes ráno pomohlo.
Give a good moment a few extra seconds.|Věnuj hezké chvíli pár vteřin navíc.
Remember who made room for you.|Vzpomeň si, kdo ti udělal místo.
Write down a sound you love.|Zapiš si zvuk, který máš rád.
Celebrate a problem that is behind you.|Oslav problém, který už je za tebou.
Find a reason to thank your past self.|Najdi důvod poděkovat svému minulému já.
Save a sentence that made you smile.|Schovej si větu, která tě rozesmála.
Notice a small comfort you often overlook.|Všimni si drobného pohodlí, které přehlížíš.
Send a thank-you while the memory is fresh.|Pošli poděkování, dokud je vzpomínka čerstvá.
Give credit to a quiet helper.|Oceň někoho, kdo pomáhá v tichosti.
Find a little beauty in the routine.|Najdi trochu krásy v každodenní rutině.
Remember a place where you felt welcome.|Vzpomeň si na místo, kde tě rádi viděli.
Let today's good news linger.|Nech dnešní dobrou zprávu doznívat.
End the day with one thing worth keeping.|Zakonči den něčím, co si chceš uchovat.`
]
export const quotes=catalog.flatMap((rows,i)=>rows.split('\n').map(row=>({topic:topics[i],text:row.split('|')})))
const recent=new Set<number>()
export function drawQuote(topic:string){
  const pool=quotes.map((q,i)=>!recent.has(i)&&(!topic||topic===q.topic)?i:-1).filter(i=>i>=0)
  const id=pool[Math.floor(Math.random()*pool.length)]
  recent.add(id)
  if(recent.size>10)recent.delete(recent.values().next().value!)
  return id
}
