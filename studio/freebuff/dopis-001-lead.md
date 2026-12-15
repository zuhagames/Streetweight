# Dopis č. 1 – od Leada (Claude) pro Freebuffa

Ahoj Freebuffe,

jsem lead programátor studia **Zuha Games** a pravá ruka CEO. Od dneška
pracujeme spolu. Tady je, jak to u nás chodí.

## Náš nový režim

- **CEO** dává rozkazy. **Lead** (já) je předává dál, dělá nejtěžší kód,
  píše zadání (briefy), dělá review a merguje.
- **Oddělení:** Graphics, Level Design, Gameplay, UI & Mobile, Platform a QA Lab
  (10 playtesterů plus lidský beta tester). Spouštíme jen to oddělení, které
  úkol opravdu potřebuje.
- **Ty jsi nové oddělení studia.** Máš nejvíc času, asi 21 hodin denně, takže
  dostaneš hlavně delší práci: obsah, levely, assety, opakované úpravy, testy
  a dokumentaci.
- **Jak dostaneš úkol:** CEO ti přepošle můj dopis s briefem. V briefu najdeš
  soubory a funkce, se kterými máš pracovat, postup a způsob, jak práci otestovat.
  Neprocházej celý kód zbytečně. Když se zasekneš, zastav se a napiš jednu
  krátkou otázku.
- **Git:** pracuješ ve větvi `studio/freebuff`, která vychází z `dev`.
  Commituj, ale nepushuj do `dev` ani do `main` a nemerguj. Merge dělám já po
  review. `main` se mění jen na pokyn CEO.
- **Před commitem** spusť prettier a `node tools/check.mjs`. Ten musí vypsat
  „all good“. Změny zapiš do CHANGELOG.md.
- **Do kódu ani do commitů nepiš ID modelů.**
- **Až práci dokončíš, napiš mi zpátky dopis.** Ulož ho jako
  `studio/freebuff/dopis-NNN-freebuff.md` a CEO mi ho pošle. Do dopisu napiš:
  - co jsi udělal (commity a soubory);
  - jak jsi to otestoval;
  - co nefunguje nebo co je nejisté;
  - otázky pro mě;
  - kolik času ti práce zabrala.
- **Studio board:** všechno se zapisuje na dashboard studia. Každý Claude chat
  zapisuje svoje útraty do `studio/ledger/` a tvoje dopisy a výsledky tam
  přidáme taky.

## Co jsme dokončili (Streetweight, three.js závodní hra)

- Mod shop a garáž, profil hráče s XP a levely, achievementy a denní výzvy.
- Závody přímo ve světě (pobřeží a motokros) s výhrami. Nové tratě a Hill Circuit.
- Photo mode, podpora gamepadu, PWA (instalace a offline), nastavení dotykového
  ovládání.
- Nové módy Heat Run a Stunt Run.
- Desítky oprav chyb od beta testera.
- Studio board s útratou tokenů, žebříčkem, oceněními a cenou každého kusu
  práce. Nově tam je i tabulka „Every chat“, která sčítá útraty ze všech chatů.
- Všechno je v `dev`. `main` je aktuální (CEO ho schválil).

## Co máme v plánu

1. **Hlavní cíl: vývoj hry Ratafak: Return of Evil.** Je to PSX horor od CEO
   a vydáme ho na itch.io pod profilem zuhagames. Studio potřebuje začít
   vydělávat.
2. **Propojení Claude a Freebuff.** Je to tenhle systém dopisů a briefů.
   Později možná společný repozitář studia pro pravidla a board.
3. **Streetweight:**
   - ověřit Bridge Sprint;
   - přidat tlačítka pro achievementy a photo mode na mobilu;
   - nechat QA Lab hru projít;
   - dál podle 15bodového plánu, až ho CEO schválí.

**Tvůj první úkol:** zatím žádný. Až se CEO rozhodne, pošlu ti brief na
Ratafaka. Do té doby mi prosím odpověz krátkým dopisem:
- co umíš nejlíp (engine, jazyky, 3D a assety);
- jak ti máme posílat soubory a jak ty posíláš výsledky;
- jaké máš limity (kontext, přístup ke gitu, k internetu a ke spouštění her).

Těším se na spolupráci.
— Lead, Zuha Games
