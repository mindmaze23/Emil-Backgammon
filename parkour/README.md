# אקדמיית הפארקור של אמיל

משחק דפדפן תלת-ממדי לאימון פארקור, עם תנועה שמכוונת להרגיש כמו Minecraft Java.
עולם אחד עם 8 מתחמים, 50 תרגילים, 4 מסלולי קומבו, מצב אינסופי, הדגמות, מאמן ואימון יומי.

## לשחק
פותחים את `dist/index.html` בכרום. צריך מקלדת ועכבר.

## לפתח
```
npm install
npm run build      # בונה את dist/index.html
npm test           # מריץ את כל ההדגמות, המסלולים, ההליכה והעכבר
npm run solve      # מחפש פתרון לכל תרגיל. אפשר גם: npm run solve -- b1,n6
npm run models     # בונה מחדש את המודלים ב-Blender (pip install bpy)
npm run compare    # משווה את המנוע ל-prismarine-physics
```

- `src/engine.js`: מנוע התנועה, 20 טיקים בשנייה
- `src/academy.js`: מתחמים, תרגילים, מסלולים ומחולל
- `src/demos.json`: פתרון מוקלט לכל תרגיל וקטע
- `src/scene.js`: ציור העולם. `src/main.js`: שליטה, מאמן ותפריט
- `src/net.js`: משחק עם חברים. חדר פרטי לפי קוד בלינק, ממסר Supabase להודעות וחיבור ישיר בין הדפדפנים לתנועה
- `assets/build_assets.py`: הדמות והנוף

להוסיף תרגיל: שורה אחת ב-`src/academy.js`, ואז `npm run solve -- <id>` ו-`npm test`.

`npm run compare` מדווח על הבדלים צפויים: הספרייה מפשטת את סדר ההתנגשות ואת בדיקת הבלוק שמתחת לשחקן.

משחק משפחתי, לא מוצר רשמי של Minecraft ולא קשור ל-Mojang או ל-Microsoft.
