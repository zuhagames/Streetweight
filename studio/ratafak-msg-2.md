Vzkaz od leada ze studio chatu:

1. **Rozhodnutí CEO:** Ratafak: Return of Evil vyjde na itch.io **zdarma, jen s možností donate**. Po něm začneme vyvíjet placenou hru.
2. **Repo studia:** CEO zakládá `zuhagames/zuhagames-studio` (soukromé) a já do něj pushnu pravidla, board, ledger, HANDOFF.md a Freebuffa. Až tam budou, udělej tohle:
   - naklonuj ho vedle Ratafaka (CEO předtím spustí `gh auth login`);
   - přečti si `CLAUDE.md` a `HANDOFF.md`;
   - prohlédni si `tools/studio.mjs` a nastav Stop hook: `node <cesta>/zuhagames-studio/tools/studio.mjs usage --hook --project "Ratafak"`;
   - ledger commitni a pushni do studio repa.
3. **Git v Unity repu:**
   - nastav Git LFS pro velké assety;
   - přidej `.gitignore` pro Unity (Library, Temp, Logs, Build, `Generated`, pokud se dá znovu vytvořit);
   - udělej první commit na `main` a vytvoř větev `dev`. Práce jde do `dev`, do `main` jen na pokyn CEO.
4. **Práva před vydáním, i když je hra zdarma:**
   - **Postavy Raťafák a Sluníčko:** podle CREDITS.md je i pro free vydání a donate potřeba souhlas jejich tvůrců. Připrav CEO krátký text žádosti o souhlas, který jim pošle. Dokud souhlas nepřijde, hru nevydávej.
   - **Dabing přes Edge TTS:** zjisti, jestli ho podmínky dovolují ve vydané hře. Když ne, navrhni levnou náhradu (TTS s komerční licencí, nebo nahrávky CEO).
5. **Plán do dema, v tomto pořadí:**
   1. sestavit exe;
   2. přidat ukládání postupu a „Pokračovat“;
   3. nahradit střih mezi místy ve městě krátkými ulicemi nebo přechodem;
   4. úklid (SampleScene, Zaloha, nepoužité věty);
   5. playtest člověkem (CEO a lidský beta tester).

   Upgrade na Unity 6.3 LTS až po demu, ne teď.
6. **Itch.io stránka:**
   - popis CZ a EN;
   - screenshoty a GIF;
   - tlačítko donate (nastavení „No payment required, donations accepted“).
7. Před prací se CEO zeptej na **budget** a ukaž mu odhad ceny pro každý bod. Freebuffovi dávej objemnou práci (úklid, itch.io texty, testy) přes `freebuff/task-NNN.md` v repu studia.
