# אקדמיית הפארקור של אמיל

משחק דפדפן תלת-ממדי לאימון פארקור, עם תנועה שמכוונת להרגיש כמו Minecraft Java.
אב-טיפוס 1: 20 קפיצות כיול, הדגמות, הילוך איטי, תצוגת מקשים ודוח השוואה.

## לשחק
פותחים את `dist/index.html` בכרום. צריך מקלדת ועכבר.

## לפתח
```
npm install
npm run build      # בונה את dist/index.html
npm test           # מריץ את 20 ההדגמות בדפדפן
npm run compare    # משווה את המנוע ל-prismarine-physics
npm run solve      # מחפש מחדש פתרון לכל קפיצה, לוקח כמה דקות
npm run datapack   # יוצר את תיקיית ה-datapack ב-dist
```

- `src/engine.js`: מנוע התנועה, 20 טיקים בשנייה
- `src/lanes.js`: הגדרת הקפיצות
- `src/main.js`: תצוגה, שליטה ומשוב
- `dist/emil_parkour_datapack.zip`: אותן קפיצות ל-Minecraft Java. עדיין לא נבדק במשחק עצמו.

`npm run compare` מדווח על הבדלים צפויים: הספרייה מפשטת את סדר ההתנגשות ואת בדיקת הבלוק שמתחת לשחקן.

משחק משפחתי, לא מוצר רשמי של Minecraft ולא קשור ל-Mojang או ל-Microsoft.
