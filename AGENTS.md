# Generátor příkladů

Použij při tvorbě nebo úpravě výukových generátorů Jana Bernarda. Nejprve si otevři jeho aktuální [Trenažér fyziky](https://bernio.cz/trenazer/) a příbuzné počítadlo, například [rovnoměrný pohyb](https://bernio.cz/pocitadla/rovnopohyb.html) nebo [rovnoměrně zrychlený pohyb](https://bernio.cz/pocitadla/nerovpohyb.html). Z nich převezmi to, co funguje: konkrétní slovní situace, krátká čísla, malý počet ovládacích prvků a postup ve vzorcích.

## Zadání
- Jeden souvislý český odstavec, klidně několik vět. Kontext, číselné údaje i otázka patří přímo do textu. Nepřidávej odrážky se známými, seznam značek ani zápis typu „a = …“.
- Střídej různé věrohodné situace, ne jen čísla ve stejné šabloně. Inspiruj se českými učebními příklady, ale texty piš vlastní. Řád čísel a jednotky ověř podle situace.
- Vybírej zadaná čísla i podle skutečných výsledků. Střídej řády a obtížnost; 1, 2 nebo 0,5 mají vyjít jen někdy. Vhodná jsou celá čísla, desetiny i jednoduché zlomky (pětiny, čtvrtiny, osminy, dvacetiny; např. 0,75, 0,125, 0,35) a přehledné dvou- i tříciferné desetinné části. Přirozené výsledky s π ukaž přesně i přibližně. Výsledek nevylepšuj pouhým hrubým zaokrouhlením; musí vycházet z hodnot skutečně uvedených v zadání.
- Vstupní údaje mají být fyzikálně přiměřené. Například 18 km/h a 4 s na cyklostezce, 45 otáček za minutu u singlu, stovky otáček za minutu při odstřeďování.

## Výběr veličin
- Automaticky dávej jen nejmenší potřebnou množinu nezávislých známých. Ruční výběr respektuj i při generování další úlohy.
- Jakmile veličinu lze jednoznačně dopočítat, opravdu zakaž její zaškrtávátko, ne pouze zvýrazni. Po odebrání známého údaje přepočítej dostupnost. Například známá obvodová rychlost a čas v rovnoměrném pohybu znamenají, že dráhu už nelze zvolit jako zadanou.
- Nezobrazuj vedle zadání duplicitní seznam dopočitatelných veličin, obecnou hlášku o všech veličinách ani tlačítko pro doplnění minima. Potřebná otázka už je v odstavci zadání.

## Ovládání a řešení
- Jedna hlavní akce „Nový příklad“ a na stránce jen jeden přepínač režimů. Nedávej odkazy na další režim nebo inspirace pod samotný generátor. Volitelné vlastní hodnoty a kontrolu odpovědi nech k dispozici.
- V MathJaxu nabídni dvě varianty řešení: Po veličinách (postupný výpočet a dosazování mezivýsledků) a Odvození jednoho vzorce (vyjádření pomocných veličin a dosazení do vztahu pro výsledek). Přepínač „Ukázat úpravy po krocích“ je standardně zapnutý. U jednotlivých rovnic popiš násobení, dělení, dosazení, zkrácení, odmocnění či jinou operaci, včetně toho, co děláme s oběma stranami. Nikdy nesázej dvojitý zlomek; nejprve rovnici vynásob jmenovatelem, přepiš na součin nebo zjednoduš. Řešení neprozrazuj hned.
- Před dosazením převeď veličiny na slučitelné jednotky SI. Každý převod ukaž i s jednotkami a jednotky připoj k dosazeným hodnotám i výsledku. Hustotu uváděj v kg/m³; před výpočtem převeď gramy na kg a litry na m³. Výukové výjimky pro výstup: molární hmotnost v g/mol a molární objem v l/mol. Pokud je použiješ ve výpočtu v SI, ukaž i jejich potřebný mezilehlý převod. Počet částic je bez jednotky.
- Vzorec, dosazení a výsledek piš pod sebe, bez implikačních šipek. Samostatná kladná čísla při dosazování neobaluj do závorek. Jednotky u čísel nech. Rovnítko s tečkou používej jen tam, kde opravdu zaokrouhluješ. Převody ukaž s konkrétním převodním faktorem přímo v řešení před prvním použitím. U kružnice zadávej úhlovou dráhu většinou v radiánech, občas ve stupních; počet otáček je samostatná veličina. Nutný převod na radiány ukaž pomocí π/180 pro stupně nebo 2π pro počet otáček.
- V běžných fyzikálních generátorech nepřidávej jednotkové převody samovolně. Používej obvyklé jednotky a měň jen ty výslovně domluvené. U kružnice: rychlost m/s nebo km/h; dráha m; poloměr m, dm nebo cm; úhlová rychlost rad/s a úhlové zrychlení rad/s²; frekvence Hz; čas a perioda s; tečné a dostředivé zrychlení m/s². Do budoucna můžeš nejprve navrhnout další přiměřený převod z české výukové praxe, ale přidej ho až po domluvě.
- Přibližný konečný výsledek zobraz na jedno desetinné místo, pokud zůstanou alespoň dvě platné číslice; u malých hodnot zobraz alespoň dvě platné číslice, případně vědecký zápis. Přesný mezivýsledek piš s rovnítkem a bez nadbytečných nul: 8, ne 8,000; 0,25, ne 0,250. Jen zaokrouhlené znovu použité mezivýsledky ukaž na tři desetinná místa; u velmi malých hodnot podle potřeby použij vědecký zápis se třemi desetinnými místy mantisy. Interně nezaokrouhluj mezivýsledky. Pro přesné vztahy použij =, po zaokrouhlení ≐ (v MathJaxu \doteq); dvojitou vlnovku nepoužívej. Kontrola musí uznat i zobrazený zaokrouhlený výsledek.
- Před nasazením zkontroluj skutečné zobrazené zadání, blokování dopočitatelných veličin, obnovu výběru po odškrtnutí, oba režimy, vlastní hodnoty a zobrazení na mobilu.

Vzor: [Pohyb po kružnici ve FYZ1SS](https://bernio.cz/FYZ1SS/pohyb-po-kruznici/generator/).
