# Arabic name lexicon: review list

Written by Claude as a draft, not checked by a native reader. Every entry here is medium or low confidence; 810 high-confidence entries are not listed. Fix an entry by changing its `ar` in lexicon.json (or the `arabic` cell of Names_AR.csv).

Conventions used throughout:
- One Arabic spelling per folded Latin key. Spelling variants of the same name share the Arabic (Girgis / Gerges / Girges / Gergis / Grges -> جرجس).
- Western forms carried by people born abroad keep their Western Arabic spelling (Joseph جوزيف, George جورج, Peter بيتر, John جون), and are not merged with the old Arabic name (يوسف, جرجس, بطرس, يوحنا).
- No vowel marks. The only shadda is in حنّة (Hanneh and its spellings) and منّة.
- Initial alef written without hamza (ابراهيم, انطوان, اسعد, ابي نادر), as in the family's own Arabic list on the Links tab. To switch to أ/إ, change these entries only; nothing else depends on it.

Coverage on the published model (model.json): named people fully in Arabic 1933/1969 = 98.2% with today's lookup, 1966/1969 = 99.8% if the lookup tokenises like the collector; unlinked spouse chips 560/684 = 81.9% (597/684 = 87.3%); family titles 10/10 = 100.0%.

## 1. Decisions to confirm first (they change many names)

These differ from the spellings in the brief or from seed.json, based on the family's own Arabic on the Links tab.

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| mikhael | مخايل | medium | 37 | male given, family | family's own register writes مخايل (Links tab, two rows); formal spelling would be ميخائيل | مخل / مخايل / مكحل ; مايكل |
| dagher | داغر | high | 26 | other (later word of a person's own name), male given, family | family's Links tab writes داغر four times; not ضاهر (Daher is a different family, kept as ضاهر) | داغر / ضغير / دغر ; داغر |
| joseph | جوزيف | medium | 25 | male given, other (later word of a person's own name) | mostly people born 1946-1997, so the modern form جوزيف; the older Arabic form is يوسف (one person has Youssef as alternate) | جوزف / جوزيف / جسف ; جوزيف |
| sandaroussi | سندروسي | high | 25 | male given, family | family's Links tab writes سندروسي three times, with س not ص | ساندروز / سندرس / ساندرز ; sandarossi |
| mary | ماري | medium | 24 | female given, other (later word of a person's own name), given (sex not recorded), male given | modern form; older women named Mary are often Mariam (مريم) in Arabic | ماري / مري / مر ; ماري |
| doumit | ضومط | medium | 18 | male given | Links tab has both ضومط and ضوميط; ضومط is the usual spelling | دومة / دمية / دمعة ; دوميت |
| abinader | ابي نادر | high | 17 | family, male given |  | بندر / بنادر / بينظير ; abinader |
| saada | سعدى | low | 16 | female given | female name; could also be سعادة; engines: both engines prefer سعادة | سعادة / سادة / سادا ; سعادة |
| susane | سوسان | low | 12 | female given, male given | mostly women born 1867-1928, so the old form سوسان; modern Susanne is سوزان; engines: engines split and neither top choice matches (input tools سوسن; translate سوزان) | سوسن / سوسان / سوزان ; سوزان |
| john | جون | medium | 11 | other (later word of a person's own name), male given | mostly modern people; one is Chorbishop Youhanna (يوحنا) whose English alternate is John | جون / جهن / جوهن ; جون |
| mantoura | منتورة | low | 11 | female given | old female name; one note uses "his", so check sex; engines: engines split and neither top choice matches (input tools منتوري; translate mantura) | منتوري / منتورا / منتورى ; mantura |
| peter | بيتر | medium | 10 | male given, other (later word of a person's own name) | mostly modern people; for ancestors the Arabic is بطرس (Links tab) | بيتر / بتر / بيتير ; بيتر |
| alkassis | القسيس | medium | 6 | male given, other (later word of a person's own name), family, other | family name Al-Kassis; also written القسيّس | القسيس / القصص / القصيص ; القسيس |
| mikhayel | مخايل | high | 4 | male given |  | مخايل / مخيل / مقهيل ; ميخائيل |

Also check, though high confidence: daher = ضاهر (a different family from Dagher), hanneh = حنّة, abinader = ابي نادر (brief wrote أبي نادر).

## 1b. Engines disagree with the chosen spelling

Checked 1265 single words against Google Input Tools (Arabic transliteration, top 5) and Google Translate (en to ar). Agreement with the chosen spelling, ignoring hamza on alef and vowel marks: Input Tools top 1 592/1265, top 5 852/1265 (918 also ignoring ة/ه and ى/ي); Translate 789/1265 (806 loose). The engines agree with each other on 555. Entries below had no engine support or a split with neither top choice matching; their confidence was lowered one step, except 13 the family itself writes this way on the Links tab. Engines are votes only: Translate often translates meaning (Rose, May, Hind) and Input Tools favours Gulf and Egyptian spellings.

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| priest | الخوري | low | 34 | other (later word of a person's own name), male given | title before the father's name ("Martha Priest Youssef") rendered the Lebanese way, as الخوري; engines: no engine proposes this (input tools بريست / برست / برزت; translate كاهن) | بريست / برست / برزت ; كاهن |
| alalam | العلم | high | 29 | family, male given |  | الألم / العالم / العلم ; العالم |
| foutine | فوتين | low | 21 | female given, other | Greek Photini; Lebanese spelling varies (فوتين / فوتينة); engines: no engine proposes this (input tools فطين / فتن / فتيني; translate fotine) | فطين / فتن / فتيني ; fotine |
| michel | ميشال | medium | 17 | male given, other (later word of a person's own name) | engines: both engines prefer ميشيل | ميشيل / ميشل / مشعل ; ميشيل |
| therese | تريز | medium | 16 | female given | engines: no engine proposes this (input tools تحرص / تهرس / تحرس; translate تيريزا) | تحرص / تهرس / تحرس ; تيريزا |
| challita | شليطا | medium | 14 | male given | engines: no engine proposes this (input tools شاليط / شاليت / شليت; translate شليتا) | شاليط / شاليت / شليت ; شليتا |
| isaac | اسحق | high | 12 | male given, other (later word of a person's own name) |  | عساك / اساس / عصاك ; إسحاق |
| anthony | انطوني | medium | 11 | male given | engines: no engine proposes this (input tools نثني / نطحني / انثنى; translate أنتوني) | نثني / نطحني / انثنى ; أنتوني |
| kozhaya | قزحيا | high | 10 | male given |  | قزحية / قزحيا / قزحيى ; كوزهايا |
| salim | سليم | high | 10 | male given |  | سلم / سليم / سالم ; سالم |
| stephan | اسطفان | high | 10 | male given, family |  | ستيفن / ستيفان / ستيفين ; ستيفان |
| tansi | طنسي | low | 9 | male given | unclear name (father in "Tansi Assaf Trad", also written Tansa); possibly a pet form of Tannous; engines: no engine proposes this (input tools تنسي / تنسى / تنس; translate تانسي) | تنسي / تنسى / تنس ; تانسي |
| assad | اسعد | medium | 8 | male given | engines: engines split and neither top choice matches (input tools أسد; translate الأسد) | أسد / أسعد / أساد ; الأسد |
| genvieve | جنفياف | medium | 8 | female given | engines: both engines prefer جينفيف | جينفيف / جنفف / جينفف ; جينفيف |
| gebrael | جبرايل | medium | 7 | male given | engines: engines split and neither top choice matches (input tools جبريل; translate جبرائيل) | جبريل / جبرال / جبرل ; جبرائيل |
| rafka | رفقا | medium | 7 | female given | engines: engines split and neither top choice matches (input tools رفقة; translate rafka) | رفقة / رفقا / رافق ; rafka |
| violette | فيوليت | medium | 7 | female given, other (later word of a person's own name) | engines: engines split and neither top choice matches (input tools فعلت; translate البنفسج) | فعلت / فيوليت / فيلت ; البنفسج |
| indary | عنداري | low | 6 | family, male given | family name; could be انداري; engines: no engine proposes this (input tools اندري / إنذار / انظري; translate indary) | اندري / إنذار / انظري ; indary |
| halloun | حلون | low | 5 | female given, other (later word of a person's own name) | appears in the nickname "Bou Halloun"; reading uncertain; engines: engines split and neither top choice matches (input tools هاللون; translate هالون) | هاللون / هلون / حالون ; هالون |
| messahieh | مسحية | low | 5 | female given | old female name; reading uncertain; engines: no engine proposes this (input tools مساحه / مسحه / مصحح; translate المسيحى) | مساحه / مسحه / مصحح ; المسيحى |
| pierre | بيار | medium | 5 | male given, other (later word of a person's own name) | engines: no engine proposes this (input tools بير / بيير / بيري; translate بيير) | بير / بيير / بيري ; بيير |
| plagia | بلاجيا | low | 5 | female given | Pelagia; engines: no engine proposes this (input tools بلاغية / بلغة / بلاغة; translate سرقة) | بلاغية / بلغة / بلاغة ; سرقة |
| ranjeh | رنجة | low | 5 | female given | old female name; reading uncertain; engines: engines split and neither top choice matches (input tools رانجه; translate رانجيه) | رانجه / رنجه / رانجح ; رانجيه |
| rose | روز | medium | 5 | female given | engines: no engine proposes this (input tools روس / روص / روسي; translate وَردَة) | روس / روص / روسي ; وَردَة |
| akl | عقل | medium | 4 | male given | engines: no engine proposes this (input tools أكل / أقل / كل; translate akl) | أكل / أقل / كل ; akl |
| bakhos | بخعوس | medium | 4 | male given | engines: both engines prefer باخوس | باخوس / بخس / بخص ; باخوس |
| bannout | بنوت | low | 4 | female given | female name; reading uncertain; engines: engines split and neither top choice matches (input tools بنت; translate bannout) | بنت / بنوت / بنوة ; bannout |
| chafic | شفيق | medium | 4 | male given | engines: no engine proposes this (input tools شفيك / شافك / كفيك; translate تشافيك) | شفيك / شافك / كفيك ; تشافيك |
| charles | شارل | medium | 4 | other (later word of a person's own name), male given | engines: no engine proposes this (input tools شارلس / شارلز / كارلس; translate تشارلز) | شارلس / شارلز / كارلس ; تشارلز |
| choifaty | شويفاتي | low | 4 | male given, family | Choueifati family; engines: no engine proposes this (input tools شفتي / شوفتي / شفاتي; translate choifaty) | شفتي / شوفتي / شفاتي ; choifaty |
| lichea | ليشع | medium | 4 | male given | family's Links tab writes Lisha as ليشع | ليش / ليكى / ليكي ; ليتشيا |
| meriana | مريانا | medium | 4 | female given | engines: engines split and neither top choice matches (input tools مرينا; translate ميريانا) | مرينا / مريانا / مرنة ; ميريانا |
| meryana | مريانا | medium | 4 | female given | engines: engines split and neither top choice matches (input tools مرينا; translate ميريانا) | مرينا / مريانا / مريان ; ميريانا |
| ramza | رمزة | low | 4 | female given | female name; engines: both engines prefer رمزا | رمزا / رمزى / رمز ; رمزا |
| roufayel | روفايل | medium | 4 | male given, other | engines: no engine proposes this (input tools رفايل / رفاييل / رفيل; translate روفاييل) | رفايل / رفاييل / رفيل ; روفاييل |
| wadiaa | وديعة | medium | 4 | female given | engines: no engine proposes this (input tools وضياء / ودعاء / وادعاء; translate wadiaa) | وضياء / ودعاء / وادعاء ; wadiaa |
| alam | العلم | low | 3 | other (later word of a person's own name), male given, family | the Al-Alam family written without "Al"; engines: no engine proposes this (input tools ألم / الأم / العام; translate علم) | ألم / الأم / العام ; علم |
| anastasia | انستاسيا | medium | 3 | female given | engines: both engines prefer اناستازيا | أناستازيا / أنستازيا / اناستازيا ; اناستازيا |
| arzeh | ارزة | medium | 3 | female given | engines: engines split and neither top choice matches (input tools رزه; translate أرزية) | رزه / يرزح / أرزه ; أرزية |
| barhalioun | برحليون | medium | 3 | male given, family, other | engines: no engine proposes this (input tools برحالين / برحلن / بارحلن; translate barhalion) | برحالين / برحلن / بارحلن ; barhalion |
| boustany | البستاني | low | 3 | family | written with ال as usual for this family; engines: both engines prefer بستاني | بستاني / بوسطن / بوستن ; بستاني |
| chayna | شاينا | low | 3 | male given | modern name; reading uncertain; engines: engines split and neither top choice matches (input tools شينة; translate تشاينا) | شينة / شاينا / شينا ; تشاينا |
| chedrawee | شدراوي | medium | 3 | family | engines: no engine proposes this (input tools كدروع / كدرو / كضرو; translate chedrawee) | كدروع / كدرو / كضرو ; chedrawee |
| doumina | ضومينا | low | 3 | female given | female form of Doumit, same first letter as ضومط; engines: no engine proposes this (input tools دومين / دومنا / ضومين; translate دومينا) | دومين / دومنا / ضومين ; دومينا |
| edmond | ادمون | medium | 3 | male given | engines: both engines prefer ادموند | إدموند / ادموند / إدمونض ; ادموند |
| foulamina | فلومينا | low | 3 | female given | Philomena; engines: no engine proposes this (input tools فلمين / فعلمنا / فلاميني; translate folamina) | فلمين / فعلمنا / فلاميني ; folamina |
| gabriel | غابريال | low | 3 | male given | modern form; the old form Gebrael is جبرايل; engines: no engine proposes this (input tools غابريل / جابريل / جبريل; translate غابرييل) | غابريل / جابريل / جبريل ; غابرييل |
| ghantous | غنطوس | high | 3 | male given |  | غنتوس / غنتوص / غنتص ; غنتوس |
| helena | هيلانة | low | 3 | female given | old form; modern would be هيلينا; engines: no engine proposes this (input tools حلنا / هيلينا / حيلنا; translate هيلينا) | حلنا / هيلينا / حيلنا ; هيلينا |
| ikkary | عكاري | medium | 3 | family | engines: engines split and neither top choice matches (input tools عقاري; translate ikary) | عقاري / عكاري / اقري ; ikary |
| kaltoum | كلثوم | medium | 3 | female given | engines: both engines prefer كلتوم | كلتوم / قلتم / قالتم ; كلتوم |
| lawoon | لاوون | medium | 3 | male given | engines: no engine proposes this (input tools لوون / لون / لو; translate com.lawoon) | لوون / لون / لو ; com.lawoon |
| lion | ليون | low | 3 | male given, other (later word of a person's own name) | English translation of the nickname Slon; may be better left out; engines: engines split and neither top choice matches (input tools لين; translate الأسد) | لين / ليون / لي ; الأسد |
| neomeh | نعومة | low | 3 | female given | old female name; engines: engines split and neither top choice matches (input tools نومه; translate نيوميه) | نومه / نعومه / نعمه ; نيوميه |
| ounslieh | اونسلية | low | 3 | female given | old female name; reading uncertain; engines: no engine proposes this (input tools أنزله / ونسله / ونصله; translate com.unslieh) | أنزله / ونسله / ونصله ; com.unslieh |
| p | الخوري | low | 3 | male given | "P" abbreviates Priest (as in "Elias P Abdallah"), rendered الخوري; engines: no engine proposes this (input tools ب / باتش / فوتوشوب; translate ص) | ب / باتش / فوتوشوب ; ص |
| rada | رضى | low | 3 | female given | female name; engines: no engine proposes this (input tools ردا / رضا / رد; translate رادا) | ردا / رضا / رد ; رادا |
| salha | صلحة | low | 3 | female given | female name; could be صالحة; engines: no engine proposes this (input tools صالحا / صالحة / صالح; translate صالحة) | صالحا / صالحة / صالح ; صالحة |
| syster | الاخت | low | 3 | female given | title of a nun ("Syster Gabrielle"); engines: both engines prefer سيستر | سيستر / سيصطر / سيستير ; سيستر |
| theresia | تريزيا | medium | 3 | female given, other | engines: no engine proposes this (input tools تحرصي / تحرص / تهرس; translate تيريزيا) | تحرصي / تحرص / تهرس ; تيريزيا |
| thresia | تريزيا | medium | 3 | female given, male given | engines: no engine proposes this (input tools تحرصي / تحرص / تهرس; translate تريسيا) | تحرصي / تحرص / تهرس ; تريسيا |
| vincent | فنسان | medium | 3 | male given | engines: no engine proposes this (input tools فينسنت / فينسينت / فنسنت; translate فنسنت) | فينسنت / فينسينت / فنسنت ; فنسنت |
| william | وليم | medium | 3 | male given | engines: engines split and neither top choice matches (input tools ويليام; translate وليام) | ويليام / ويليم / وليام ; وليام |
| adra | عذرا | low | 2 | female given | female name (the Virgin); engines: engines split and neither top choice matches (input tools أدرى; translate عدرا) | أدرى / عدرا / عذرا ; عدرا |
| albert | البير | medium | 2 | male given | engines: both engines prefer ألبرت | ألبرت / ألبيرت / البرت ; ألبرت |
| badiaa | بديعة | medium | 2 | female given | engines: no engine proposes this (input tools بضياء / بدعاء / بادعاء; translate البادية) | بضياء / بدعاء / بادعاء ; البادية |
| bernard | برنار | medium | 2 | male given | engines: both engines prefer برنارد | برنارد / بيرنارد / برنارض ; برنارد |
| chaya | شايا | medium | 2 | male given | engines: engines split and neither top choice matches (input tools شي; translate تشايا) | شي / شيا / شايا ; تشايا |
| cheikh | الشيخ | medium | 2 | male given, family | engines: both engines prefer شيخ | شيخ / شيقه / كيكه ; شيخ |
| chorbishop | الخوري الاسقف | low | 2 | male given | church title (chorbishop); engines: no engine proposes this (input tools كهربيشب / شربيشب / شربشب; translate chorbishop) | كهربيشب / شربيشب / شربشب ; chorbishop |
| daad | دعد | medium | 2 | female given | engines: both engines prefer داد | داد / ضاد / ذاد ; داد |
| dayane | ديان | medium | 2 | female given | engines: engines split and neither top choice matches (input tools دين; translate دايان) | دين / ديان / ديني ; دايان |
| eugenie | اوجيني | medium | 2 | female given | engines: no engine proposes this (input tools اغني / جني / اجني; translate يوجيني) | اغني / جني / اجني ; يوجيني |
| fadia | فادية | medium | 2 | female given | engines: engines split and neither top choice matches (input tools فاضية; translate فاديا) | فاضية / فادية / فضية ; فاديا |
| fernand | فرنان | medium | 2 | male given | engines: both engines prefer فرناند | فرناند / فيرناند / فرنانض ; فرناند |
| foutina | فوتين | low | 2 | female given | same name as Foutine; engines: no engine proposes this (input tools فتنة / فيوتنا / فطين; translate فوتينا) | فتنة / فيوتنا / فطين ; فوتينا |
| gabrielle | غابريال | medium | 2 | female given, other (later word of a person's own name) | engines: no engine proposes this (input tools غابريل / غابرييل / جابريل; translate غابرييل) | غابريل / غابرييل / جابريل ; غابرييل |
| gaelle | غاييل | medium | 2 | female given | engines: no engine proposes this (input tools جل / جعل / جال; translate جايلي) | جل / جعل / جال ; جايلي |
| gerard | جيرار | medium | 2 | male given | engines: both engines prefer جيرارد | جيرارد / جرارد / جرارض ; جيرارد |
| gilbert | جيلبير | medium | 2 | male given | engines: both engines prefer جيلبرت | جيلبرت / جلبرت / جيلبرة ; جيلبرت |
| grace | غريس | medium | 2 | female given | engines: no engine proposes this (input tools جرس / جرش / جراس; translate جمال) | جرس / جرش / جراس ; جمال |
| helany | هيلانة | low | 2 | female given | same name as Hilaneh; engines: no engine proposes this (input tools حلاني / حلان / هيلان; translate helany) | حلاني / حلان / هيلان ; helany |
| issac | اسحق | medium | 2 | male given | engines: no engine proposes this (input tools عساك / اساس / عصاك; translate إسحاق) | عساك / اساس / عصاك ; إسحاق |
| jahjah | جحجاح | low | 2 | male given | could be جحجح; engines: no engine proposes this (input tools جهجاه / جهجة / جحجة; translate جاجا) | جهجاه / جهجة / جحجة ; جاجا |
| joy | جوي | medium | 2 | male given, female given | engines: engines split and neither top choice matches (input tools جي; translate مرح) | جي / جوي / ج ; مرح |
| khoury | الخوري | high | 2 | family |  | خوري / قهري / خري ; خوري |
| lama | لمى | medium | 2 | female given | engines: engines split and neither top choice matches (input tools لما; translate لاما) | لما / لم / لمى ; لاما |
| lichaa | ليشع | medium | 2 | male given | engines: no engine proposes this (input tools لعشاء / ليش / لشا; translate lichaa) | لعشاء / ليش / لشا ; lichaa |
| loubbos | لبوس | low | 2 | male given | alternate of Philip; same name as Lebbous; engines: engines split and neither top choice matches (input tools لوبوس; translate loubbos) | لوبوس / لبس / لوبس ; loubbos |
| martha | مرتا | medium | 2 | female given | engines: both engines prefer مارثا | مارثا / مرثا / مرته ; مارثا |
| mergueritte | مرغريت | medium | 2 | female given, other (later word of a person's own name) | engines: no engine proposes this (input tools مرجورت / مرجورط / مرجرت; translate ميرغريت) | مرجورت / مرجورط / مرجرت ; ميرغريت |
| miled | ميلاد | medium | 2 | male given | engines: no engine proposes this (input tools ملد / ملذ / ميلد; translate ميل) | ملد / ملذ / ميلد ; ميل |
| nicolas | نقولا | medium | 2 | male given | engines: both engines prefer نيكولاس | نيكولاس / نيكلس / نيكولاص ; نيكولاس |
| nouhra | نوهرا | medium | 2 | family | engines: both engines prefer نهرا | نهرا / نهر / نحر ; نهرا |
| paula | باولا | medium | 2 | female given | engines: engines split and neither top choice matches (input tools بلا; translate بولا) | بلا / بولا / باولا ; بولا |
| robert | روبير | medium | 2 | male given | engines: both engines prefer روبرت | روبرت / روبيرت / روبرة ; روبرت |
| roufael | روفايل | high | 2 | male given |  | رفال / رفل / رفايل ; روفائيل |
| saiida | سعيدة | medium | 2 | female given | engines: engines split and neither top choice matches (input tools سيدة; translate صيدا) | سيدة / صيدا / سيدى ; صيدا |
| salious | ساليوس | low | 2 | female given, male given | female name; reading uncertain; engines: no engine proposes this (input tools سليس / سلس / ثالوث; translate بارز) | سليس / سلس / ثالوث ; بارز |
| sandaroussy | سندروسي | medium | 2 | male given, family | engines: no engine proposes this (input tools ساندروز / سندرس / ساندرز; translate sandaroussy) | ساندروز / سندرس / ساندرز ; sandaroussy |
| sawma | صوما | medium | 2 | family | engines: engines split and neither top choice matches (input tools سوما; translate ساوما) | سوما / سومة / صوما ; ساوما |
| son | سون | low | 2 | other (later word of a person's own name), other | part of "John_Son"; may be the surname Johnson; engines: engines split and neither top choice matches (input tools سن; translate ابن) | سن / سون / صون ; ابن |
| thalia | تاليا | medium | 2 | female given | engines: no engine proposes this (input tools تحلية / ثلة / ظلي; translate ثاليا) | تحلية / ثلة / ظلي ; ثاليا |
| youlina | يولينا | medium | 2 | female given | engines: no engine proposes this (input tools يلينا / يلين / يلعن; translate جولينا) | يلينا / يلين / يلعن ; جولينا |
| youlita | يوليتا | medium | 2 | female given | engines: no engine proposes this (input tools يليت / يلت / يليتا; translate youlita) | يليت / يلت / يليتا ; youlita |
| youssfieh | يوسفية | medium | 2 | female given | engines: no engine proposes this (input tools يوصفه / يصفه / يسفه; translate اليوسفية) | يوصفه / يصفه / يسفه ; اليوسفية |
| zalfa | زلفا | medium | 2 | female given | engines: no engine proposes this (input tools زلفى / زلفة / زلف; translate زلفة) | زلفى / زلفة / زلف ; زلفة |
| zarrouf | زروف | low | 2 | female given | female name; reading uncertain; engines: both engines prefer ظروف | ظروف / ظرووف / ظرف ; ظروف |
| aakleh | عاقلة | low | 1 | female given | female name; reading uncertain; engines: both engines prefer أكلة | اكله / أكله / آكله ; أكلة |
| abouad | ابو عاد | low | 1 | male given | unclear word; engines: no engine proposes this (input tools عبود / عبد / أبعاد; translate abouad) | عبود / عبد / أبعاد ; abouad |
| adba | عدبا | low | 1 | female given | female name; reading uncertain; engines: no engine proposes this (input tools أدبا / أدب / أدبى; translate adba) | أدبا / أدب / أدبى ; adba |
| adla | عادلة | low | 1 | female given | female name; engines: no engine proposes this (input tools أدلى / أدلة / عدلى; translate أدلا) | أدلى / أدلة / عدلى ; أدلا |
| agness | اغنس | medium | 1 | other (later word of a person's own name) | engines: no engine proposes this (input tools جنس / اجنس / جنز; translate agness) | جنس / اجنس / جنز ; agness |
| agnesse | اغنس | medium | 1 | female given | engines: no engine proposes this (input tools جنس / اجنس / جنسي; translate agnesse) | جنس / اجنس / جنسي ; agnesse |
| akiki | عقيقي | medium | 1 | family | engines: no engine proposes this (input tools عقيق / كيكي / كيك; translate أكيكي) | عقيق / كيكي / كيك ; أكيكي |
| alalaam | العلم | medium | 1 | family | engines: no engine proposes this (input tools الألام / الآلام / العلام; translate العالم) | الألام / الآلام / العلام ; العالم |
| alalm | العلم | medium | 1 | family | engines: engines split and neither top choice matches (input tools الألم; translate علم) | الألم / العلم / الالم ; علم |
| alawit | العويط | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools ألوية / الأوعية / علوية; translate alawit) | ألوية / الأوعية / علوية ; alawit |
| alindary | العنداري | low | 1 | family | same family as Indary; reading uncertain; engines: no engine proposes this (input tools الإنذار / النظري / الاندر; translate alindary) | الإنذار / النظري / الاندر ; alindary |
| almir | الامير | low | 1 | family | family name Al-Amir; engines: both engines prefer ألمير | المير / المر / المعير ; ألمير |
| alshakouh | الشاكوش | low | 1 | male given | probably a slip for Alshakoush; engines: no engine proposes this (input tools الشكوه / الشقه / الشاقه; translate الشاكوه) | الشكوه / الشقه / الشاقه ; الشاكوه |
| anastesious | انسطاسيوس | medium | 1 | male given | engines: no engine proposes this (input tools نستسص / نستسس / نستسث; translate مخدر) | نستسص / نستسس / نستسث ; مخدر |
| angelle | انجيل | medium | 1 | female given | engines: engines split and neither top choice matches (input tools أنجل; translate angelle) | أنجل / أنجيل / انجل ; angelle |
| armez | ارمز | low | 1 | other (later word of a person's own name) | modern surname; reading uncertain; engines: engines split and neither top choice matches (input tools رمز; translate أرميز) | رمز / يرمز / رميز ; أرميز |
| aster | استير | medium | 1 | female given | engines: engines split and neither top choice matches (input tools أسطر; translate أستر) | أسطر / أستر / أستير ; أستر |
| auror | اورور | medium | 1 | male given | engines: no engine proposes this (input tools عرعر / ورور / عرعور; translate شفق) | عرعر / ورور / عرعور ; شفق |
| aurore | اورور | medium | 1 | female given | engines: no engine proposes this (input tools عرعر / ورور / عرعور; translate الشفق) | عرعر / ورور / عرعور ; الشفق |
| ba'ino | بعينو | low | 1 | family | family name; reading uncertain; engines: no engine proposes this (input tools بإنه / بأنه / بائن; translate باينو) | بإنه / بأنه / بائن ; باينو |
| badwani | بدواني | medium | 1 | male given | engines: no engine proposes this (input tools بدون / بدوني / بعدواني; translate بادواني) | بدون / بدوني / بعدواني ; بادواني |
| badwany | بدواني | medium | 1 | male given | engines: no engine proposes this (input tools بدوني / بعدواني / بدون; translate badwany) | بدوني / بعدواني / بدون ; badwany |
| barsita | برسيتا | low | 1 | female given | female name; reading uncertain; engines: no engine proposes this (input tools برست / برزت / بارزت; translate بارسيتا) | برست / برزت / بارزت ; بارسيتا |
| barsitta | برسيتا | low | 1 | female given | female name; reading uncertain; engines: no engine proposes this (input tools برست / برزت / بارزت; translate بارسيتا) | برست / برزت / بارزت ; بارسيتا |
| bedwen | بدوان | low | 1 | male given | male name; reading uncertain; engines: no engine proposes this (input tools بدون / بدو / بيضون; translate com.bedwen) | بدون / بدو / بيضون ; com.bedwen |
| benoite | بنوات | low | 1 | female given | French Benoite; engines: no engine proposes this (input tools بنيت / بنت / بنيتي; translate البنوايت) | بنيت / بنت / بنيتي ; البنوايت |
| bernsdette | برناديت | medium | 1 | female given | engines: no engine proposes this (input tools برنسدت / برنسدط / برنسضت; translate bernsdette) | برنسدت / برنسدط / برنسضت ; bernsdette |
| bert | برت | low | 1 | female given | female name; reading uncertain; engines: engines split and neither top choice matches (input tools برة; translate بيرت) | برة / برت / برط ; بيرت |
| bouanny | بوعني | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools بني / بوني / باني; translate بواني) | بني / بوني / باني ; بواني |
| bouraad | بو رعد | medium | 1 | family | engines: no engine proposes this (input tools براد / بورد / برد; translate بوراد) | براد / بورد / برد ; بوراد |
| boutayea | بو طايع | low | 1 | family | family name; reading uncertain; engines: no engine proposes this (input tools بتايا / بوتي / بتيي; translate بوتاية) | بتايا / بوتي / بتيي ; بوتاية |
| boutercia | بطرسية | low | 1 | female given | female form of Boutros; engines: no engine proposes this (input tools بتركيا / بوتركي / بتركي; translate boutercia) | بتركيا / بوتركي / بتركي ; boutercia |
| bouterssiya | بطرسية | low | 1 | female given | female form of Boutros; engines: no engine proposes this (input tools بترسيا / بترسيى / بترسية; translate boterssiya) | بترسيا / بترسيى / بترسية ; boterssiya |
| boutoubia | بو طوبيا | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools بتوبة / بتعبئة / بطبعة; translate boutubia) | بتوبة / بتعبئة / بطبعة ; boutubia |
| boutrcia | بطرسية | low | 1 | female given | female form of Boutros; engines: no engine proposes this (input tools بتركيا / بوتركي / بتركي; translate boutrcia) | بتركيا / بوتركي / بتركي ; boutrcia |
| catherine | كاترين | medium | 1 | female given | engines: both engines prefer كاثرين | كاثرين / كثيرين / كاثرينى ; كاثرين |
| chaachouaa | شعشوعة | low | 1 | female given | old female name; engines: no engine proposes this (input tools شاشة / شاشا / شاشو; translate chaachouaa) | شاشة / شاشا / شاشو ; chaachouaa |
| chaanine | شعنين | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools كانن / شنين / كانني; translate تشانين) | كانن / شنين / كانني ; تشانين |
| chafica | شفيقة | medium | 1 | female given | engines: no engine proposes this (input tools شفيك / شافك / كافكا; translate تشافيكا) | شفيك / شافك / كافكا ; تشافيكا |
| chawbah | شوبح | low | 1 | male given | male name; reading uncertain; engines: no engine proposes this (input tools شعوبه / كوبه / كوبيه; translate chawbah) | شعوبه / كوبه / كوبيه ; chawbah |
| chehaden | شحادة | low | 1 | male given | probably a slip for Chehadeh; engines: no engine proposes this (input tools شهد / شهاد / شحاد; translate شحادين) | شهد / شهاد / شحاد ; شحادين |
| chemoneh | شموني | low | 1 | female given | female name, four spellings; reading uncertain; engines: no engine proposes this (input tools كمونه / كمنه / كمنح; translate chemoneh) | كمونه / كمنه / كمنح ; chemoneh |
| chemoney | شموني | low | 1 | female given | female name, four spellings; reading uncertain; engines: no engine proposes this (input tools شيمون / شمعون / شمن; translate chemoney) | شيمون / شمعون / شمن ; chemoney |
| chemouney | شموني | low | 1 | female given | female name, four spellings; reading uncertain; engines: no engine proposes this (input tools شمعون / شيمون / كمون; translate chemuney) | شمعون / شيمون / كمون ; chemuney |
| chemouny | شموني | low | 1 | female given | female name, four spellings; reading uncertain; engines: no engine proposes this (input tools شمعون / شيمون / كمون; translate chemuny) | شمعون / شيمون / كمون ; chemuny |
| chloeh | كلوي | medium | 1 | female given | engines: no engine proposes this (input tools سهله / شله / كله; translate chloeh) | سهله / شله / كله ; chloeh |
| chnaniiri | شنانيري | low | 1 | family | family name; reading uncertain; engines: no engine proposes this (input tools كنانير / كنانيرى / شنانر; translate chnaniiri) | كنانير / كنانيرى / شنانر ; chnaniiri |
| chned | شند | low | 1 | female given | unclear name ("Chned_shon"); engines: engines split and neither top choice matches (input tools كند; translate chned) | كند / كنيد / كنعد ; chned |
| choyfaty | شويفاتي | medium | 1 | family | engines: no engine proposes this (input tools كويفاتي / شيفت / كيفت; translate com.choyfaty) | كويفاتي / شيفت / كيفت ; com.choyfaty |
| crystelle | كريستيل | medium | 1 | female given | engines: engines split and neither top choice matches (input tools كريستل; translate بلورية) | كريستل / كريستيل / كريستلى ; بلورية |
| daibes | ضعيبس | low | 1 | male given | family name; could be ديبس; engines: no engine proposes this (input tools ديبس / دعيبس / دعبس; translate دعيبس) | ديبس / دعيبس / دعبس ; دعيبس |
| daou | ضو | low | 1 | family | family name; engines: engines split and neither top choice matches (input tools دو; translate داو) | دو / ذو / داو ; داو |
| daybes | ضعيبس | low | 1 | other | same family as Daibes; reading uncertain; engines: no engine proposes this (input tools ديبس / دعيبس / ديبص; translate daybes) | ديبس / دعيبس / ديبص ; daybes |
| denise | دنيز | medium | 1 | female given | engines: engines split and neither top choice matches (input tools دنيس; translate دينيس) | دنيس / دينيس / دنس ; دينيس |
| dorania | دورانيا | low | 1 | female given | female name; reading uncertain; engines: no engine proposes this (input tools دورانية / دورنا / دورني; translate dorania) | دورانية / دورنا / دورني ; dorania |
| doresieh | دورسية | low | 1 | female given | female name; reading uncertain; engines: engines split and neither top choice matches (input tools درسه; translate دوريسيه) | درسه / درزيه / ضرسه ; دوريسيه |
| dowayhi | الدويهي | low | 1 | male given | written with ال as usual for this family; engines: no engine proposes this (input tools ضويحي / دويه / ذويه; translate dowayhi) | ضويحي / دويه / ذويه ; dowayhi |
| edward | ادوار | medium | 1 | male given | engines: both engines prefer إدوارد | إدوارد / ادوارد / ايدوارد ; إدوارد |
| elisabat | اليزابيت | medium | 1 | female given | engines: no engine proposes this (input tools الإصابات / الإصابة / العصابات; translate إليسابات) | الإصابات / الإصابة / العصابات ; إليسابات |
| elizabeth | اليزابيت | medium | 1 | female given | engines: both engines prefer إليزابيث | إليزابيث / إليزابث / اليزابيث ; إليزابيث |
| ema | ايما | medium | 1 | female given | engines: engines split and neither top choice matches (input tools إما; translate ema) | إما / عما / اما ; ema |
| esperance | اسبيرانس | medium | 1 | female given | engines: engines split and neither top choice matches (input tools اسبرانك; translate الترجي) | اسبرانك / اسبرانس / اسبيرانك ; الترجي |
| essy | ايسي | low | 1 | female given | female name; reading uncertain; engines: no engine proposes this (input tools إسي / عسي / عصي; translate essy) | إسي / عسي / عصي ; essy |
| fajloun | فجلون | low | 1 | family | family name; reading uncertain; engines: no engine proposes this (input tools فجلن / فاجلن / فعجلن; translate fajloun) | فجلن / فاجلن / فعجلن ; fajloun |
| folamina | فلومينا | low | 1 | female given | Philomena; engines: no engine proposes this (input tools فلمين / فعلمنا / فلاميني; translate folamina) | فلمين / فعلمنا / فلاميني ; folamina |
| fouleh | فولا | low | 1 | female given | same as Foula; reading uncertain; engines: no engine proposes this (input tools فله / فوله / فعله; translate فولة) | فله / فوله / فعله ; فولة |
| froscina | فروسينا | low | 1 | female given | Euphrosyne; reading uncertain; engines: no engine proposes this (input tools فرسكنا / فرسكنى / فرسكنة; translate com.froscina) | فرسكنا / فرسكنى / فرسكنة ; com.froscina |
| gebrayel | جبرايل | medium | 1 | male given | engines: engines split and neither top choice matches (input tools جبريل; translate جبرائيل) | جبريل / غبريل / جبرايل ; جبرائيل |
| gedoun | جدعون | low | 1 | male given | male name (Gideon); engines: engines split and neither top choice matches (input tools غضون; translate جدون) | غضون / جدعون / جيدون ; جدون |
| geitany | جعيتاني | low | 1 | family | family name; engines: no engine proposes this (input tools جيتني / جتني / جئتني; translate فرحة) | جيتني / جتني / جئتني ; فرحة |
| genadech | جناديش | low | 1 | male given | unclear name; engines: no engine proposes this (input tools جندك / جندش / جنديش; translate com.genadech) | جندك / جندش / جنديش ; com.genadech |
| geovany | جيوفاني | medium | 1 | male given | engines: engines split and neither top choice matches (input tools جفاني; translate com.جيوفاني) | جفاني / جوفاني / جيوفاني ; com.جيوفاني |
| germaine | جرمين | medium | 1 | female given | engines: both engines prefer جيرمين | جيرمين / جرمان / جيرمان ; جيرمين |
| germen | جرمين | low | 1 | male given | male name; reading uncertain; engines: no engine proposes this (input tools جيرمن / جرم / جيرمين; translate الألمانية) | جيرمن / جرم / جيرمين ; الألمانية |
| ghiwa | غيوى | low | 1 | female given | female name; reading uncertain; engines: no engine proposes this (input tools غوى / غوا / غو; translate غيوة) | غوى / غوا / غو ; غيوة |
| graziella | غرازييلا | medium | 1 | female given | engines: no engine proposes this (input tools جرزيلا / جرزيلى / جرزيلة; translate جرازيلا) | جرزيلا / جرزيلى / جرزيلة ; جرازيلا |
| greidiny | غريديني | low | 1 | family | family name; engines: no engine proposes this (input tools غرضين / غرديني / غردين; translate جريديني) | غرضين / غرديني / غردين ; جريديني |
| hana | حنّة | low | 1 | female given | one woman of an old generation, so probably Hanneh; modern Hana would be هنا; engines: both engines prefer هناء | هنا / هانى / حنا ; هناء |
| heleneh | هيلانة | medium | 1 | female given | engines: no engine proposes this (input tools هلنه / هلنح / هيلينه; translate هيلينه) | هلنه / هلنح / هيلينه ; هيلينه |
| heni | هاني | low | 1 | family | part of "Patricia El Heni"; engines: no engine proposes this (input tools هني / حني / هيني; translate هيني) | هني / حني / هيني ; هيني |
| housseiny | الحسيني | low | 1 | male given | same family as Alhoussayni; engines: both engines prefer حسيني | حسيني / حسني / حسين ; حسيني |
| hsnna | حسنا | low | 1 | male given | unclear spelling; engines: engines split and neither top choice matches (input tools حسنى; translate hsnna) | حسنى / حسنة / حسنا ; hsnna |
| iskandara | اسكندرة | low | 1 | female given | female name; engines: no engine proposes this (input tools إسكندر / اسكندر / إسكندري; translate اسكندرية) | إسكندر / اسكندر / إسكندري ; اسكندرية |
| jade | جايد | low | 1 | female given | modern female name; engines: no engine proposes this (input tools جد / جاد / جدي; translate يشم) | جد / جاد / جدي ; يشم |
| jana | جنى | medium | 1 | female given | engines: both engines prefer جانا | جانا / جنا / جانى ; جانا |
| janelle | جانيل | medium | 1 | female given | engines: engines split and neither top choice matches (input tools جانل; translate janelle) | جانل / جانلى / جنل ; janelle |
| jeandark | جاندارك | medium | 1 | female given | engines: engines split and neither top choice matches (input tools جندرك; translate com.jeandark) | جندرك / جندرق / جندارك ; com.jeandark |
| jose | جوزيه | medium | 1 | male given | engines: no engine proposes this (input tools جوس / جس / جوز; translate خوسيه) | جوس / جس / جوز ; خوسيه |
| josé | جوزيه | medium | 1 | male given | engines: no engine proposes this (input tools جوسé / جس / جوز; translate خوسيه) | جوسé / جس / جوز ; خوسيه |
| justen | جاستن | medium | 1 | male given | engines: both engines prefer جوستين | جوستين / جستن / جوست ; جوستين |
| kalimeh | كليمة | low | 1 | female given | female form of Kalim; engines: both engines prefer كلمة | كلمه / قلمه / كلمح ; كلمة |
| karan | كرم | low | 1 | family | probably a slip for Karam; engines: no engine proposes this (input tools قران / قرن / قارن; translate كاران) | قران / قرن / قارن ; كاران |
| karkar | قرقر | low | 1 | family | family name; reading uncertain; engines: engines split and neither top choice matches (input tools كركر; translate كركار) | كركر / قرقر / كاركر ; كركار |
| karrouch | كروش | low | 1 | female given | female name; reading uncertain; engines: engines split and neither top choice matches (input tools قروش; translate كاروش) | قروش / كروش / قرش ; كاروش |
| kasseme | قاسمة | low | 1 | male given | male name; reading uncertain; engines: no engine proposes this (input tools قاسم / قسم / قاسمي; translate قاسمي) | قاسم / قسم / قاسمي ; قاسمي |
| kate | كايت | medium | 1 | female given | engines: no engine proposes this (input tools كات / قط / كت; translate كيت) | كات / قط / كت ; كيت |
| keven | كيفن | medium | 1 | male given | engines: engines split and neither top choice matches (input tools كفن; translate keven) | كفن / كيف / كيفن ; keven |
| khalifen | خليفة | low | 1 | family | probably a slip for Khalifeh; engines: no engine proposes this (input tools خليف / خلف / خالف; translate khalifen) | خليف / خلف / خالف ; khalifen |
| ksas | قصاص | low | 1 | family | family name; reading uncertain; engines: engines split and neither top choice matches (input tools قصص; translate ksas) | قصص / قصاص / كساس ; ksas |
| kwanitta | خوانيتا | medium | 1 | female given | engines: no engine proposes this (input tools كونتا / كونت / كونته; translate kwanita) | كونتا / كونت / كونته ; kwanita |
| laupar | لوبار | low | 1 | male given | foreign surname; engines: no engine proposes this (input tools لبر / لاعبر / لعبر; translate لابار) | لبر / لاعبر / لعبر ; لابار |
| layel | ليال | low | 1 | female given | female name; engines: both engines prefer ليل | ليل / لايل / لايعل ; ليل |
| lebbos | لبوس | medium | 1 | male given | engines: engines split and neither top choice matches (input tools لبس; translate com.lebbos) | لبس / لبوس / لبث ; com.lebbos |
| licha | ليشع | medium | 1 | male given | engines: no engine proposes this (input tools ليش / ليكى / ليك; translate ليتشا) | ليش / ليكى / ليك ; ليتشا |
| lodvit | لودفيت | low | 1 | male given | foreign name; engines: no engine proposes this (input tools لدفعة / لدفعه / لودفية; translate lodvit) | لدفعة / لدفعه / لودفية ; lodvit |
| luke | لوك | medium | 1 | male given | engines: engines split and neither top choice matches (input tools لك; translate لوقا) | لك / لوك / لكي ; لوقا |
| mahab | مهاب | low | 1 | female given | female name; reading uncertain; engines: engines split and neither top choice matches (input tools محب; translate mahab) | محب / مهب / مهاب ; mahab |
| marguerite | مرغريت | medium | 1 | female given | engines: no engine proposes this (input tools مارجريت / مارغريت / مارجريتى; translate مارغريت) | مارجريت / مارغريت / مارجريتى ; مارغريت |
| margueritte | مرغريت | medium | 1 | female given | engines: no engine proposes this (input tools مارجريت / مارغريت / مارجريتى; translate مارغريت) | مارجريت / مارغريت / مارجريتى ; مارغريت |
| mariella | ماريلا | medium | 1 | female given | engines: no engine proposes this (input tools مريلة / ميريلا / مارلي; translate مارييلا) | مريلة / ميريلا / مارلي ; مارييلا |
| marielle | ماريال | medium | 1 | female given | engines: no engine proposes this (input tools مارلي / ميريل / ميرل; translate مارييل) | مارلي / ميريل / ميرل ; مارييل |
| massabny | مسابني | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools مصابني / مزبن / مصابن; translate com.masabny) | مصابني / مزبن / مصابن ; com.masabny |
| medled | مدلج | low | 1 | male given | probably a slip for Medlej; engines: no engine proposes this (input tools مدلد / معدلد / مدلض; translate تدخلت) | مدلد / معدلد / مدلض ; تدخلت |
| mesarra | مسرة | low | 1 | female given | female name; engines: no engine proposes this (input tools مصرى / مصر / مسارا; translate مسارّا) | مصرى / مصر / مسارا ; مسارّا |
| messahiyeh | مسحية | low | 1 | female given | same as Messahieh; reading uncertain; engines: no engine proposes this (input tools مسيحيه / مساحيه / مساهيه; translate المسيحيّة) | مسيحيه / مساحيه / مساهيه ; المسيحيّة |
| messehieh | مسحية | low | 1 | female given | same as Messahieh; reading uncertain; engines: no engine proposes this (input tools مسيحيه / مسحه / مصحح; translate meseheheh) | مسيحيه / مسحه / مصحح ; meseheheh |
| michayel | مخايل | medium | 1 | male given | engines: no engine proposes this (input tools ميشيل / ميكايل / ميكيل; translate مايكل) | ميشيل / ميكايل / ميكيل ; مايكل |
| mickhael | مخايل | medium | 1 | male given | engines: no engine proposes this (input tools مكحل / مكهل / مسخل; translate مايكل) | مكحل / مكهل / مسخل ; مايكل |
| mikael | مخايل | low | 1 | male given | same name as Mikhael; engines: no engine proposes this (input tools ميكال / مقال / ميكل; translate ميكائيل) | ميكال / مقال / ميكل ; ميكائيل |
| mildeh | ميلادة | low | 1 | female given | female form of Milad; engines: no engine proposes this (input tools ملده / ملدح / ملديه; translate ميلده) | ملده / ملدح / ملديه ; ميلده |
| miledeh | ميلادة | medium | 1 | female given | engines: no engine proposes this (input tools ملده / ملدح / ملديه; translate ميلدة) | ملده / ملدح / ملديه ; ميلدة |
| minerva | مينرفا | medium | 1 | female given | engines: no engine proposes this (input tools منيرفا / منعرف / منعرفه; translate مينيرفا) | منيرفا / منعرف / منعرفه ; مينيرفا |
| miryana | مريانا | medium | 1 | female given | engines: engines split and neither top choice matches (input tools مرينا; translate ميريانا) | مرينا / مريانا / ميريان ; ميريانا |
| mosestrad | موسى طراد | low | 1 | family | two names typed without a space; engines: no engine proposes this (input tools مسسترد / مسسترض / مؤسسترد; translate com.mosestrad) | مسسترد / مسسترض / مؤسسترد ; com.mosestrad |
| mousalli | مصلي | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools موصللي / موصلي / موسلي; translate موصلي) | موصللي / موصلي / موسلي ; موصلي |
| mrina | مارينا | low | 1 | female given | probably a slip for Marina; engines: both engines prefer مرينا | مرينا / مرنة / مرين ; مرينا |
| nabrich | نبريش | low | 1 | family | family name; reading uncertain; engines: engines split and neither top choice matches (input tools نبرش; translate nabrich) | نبرش / نابرش / نعبرش ; nabrich |
| nada | ندى | medium | 1 | female given | engines: engines split and neither top choice matches (input tools نادى; translate لا شيء) | نادى / ندى / ندا ; لا شيء |
| naffaa | نفاع | medium | 1 | male given | engines: no engine proposes this (input tools نافا / نفى / نافعة; translate نافع) | نافا / نفى / نافعة ; نافع |
| nazirz | نظيرة | low | 1 | female given | typing slip for Nazira; engines: no engine proposes this (input tools نظيرز / نذيرز / نظيرذ; translate نزيرز) | نظيرز / نذيرز / نظيرذ ; نزيرز |
| nehemtalla | نعمة الله | medium | 1 | male given | engines: no engine proposes this (input tools نحمتلا / نحمطلا / نحمتلى; translate nehemtalla) | نحمتلا / نحمطلا / نحمتلى ; nehemtalla |
| nehman | نعمان | low | 1 | male given | male name; could be نهمان; engines: no engine proposes this (input tools نهما / نحما / نحمن; translate نيمان) | نهما / نحما / نحمن ; نيمان |
| neome | نعومي | low | 1 | female given | Naomi; engines: no engine proposes this (input tools نوم / نعم / نم; translate نيوم) | نوم / نعم / نم ; نيوم |
| neomi | نعومي | medium | 1 | female given | engines: engines split and neither top choice matches (input tools نومي; translate neomi) | نومي / نوم / نمي ; neomi |
| nssib | نسيب | medium | 1 | male given | engines: engines split and neither top choice matches (input tools نصيب; translate nssib) | نصيب / نسيب / نسب ; nssib |
| oula | علا | medium | 1 | female given | engines: no engine proposes this (input tools أولى / أولا / أعلى; translate أولا) | أولى / أولا / أعلى ; أولا |
| ounslia | اونسلية | low | 1 | female given | same as Ounslieh; reading uncertain; engines: no engine proposes this (input tools ونصلي / أنزل / أنزلي; translate com.unslia) | ونصلي / أنزل / أنزلي ; com.unslia |
| pasquale | باسكال | medium | 1 | female given | engines: no engine proposes this (input tools بصقل / بثقل / بعسقل; translate باسكوال) | بصقل / بثقل / بعسقل ; باسكوال |
| pekedis | بيكيديس | low | 1 | male given | foreign surname; engines: no engine proposes this (input tools بقدس / بقضيص / بقضيس; translate pekedis) | بقدس / بقضيص / بقضيس ; pekedis |
| piere | بيار | medium | 1 | male given | engines: no engine proposes this (input tools بير / بيير / بيري; translate بيير) | بير / بيير / بيري ; بيير |
| ptiest | الخوري | low | 1 | male given | typing slip for Priest; engines: no engine proposes this (input tools بتيست / بتيسة / بتست; translate ptiest) | بتيست / بتيسة / بتست ; ptiest |
| quel | كيل | low | 1 | male given | foreign surname; reading uncertain; engines: no engine proposes this (input tools قول / قل / قيل; translate كويل) | قول / قل / قيل ; كويل |
| raffic | رفيق | medium | 1 | male given | engines: no engine proposes this (input tools رفعك / رفس / رافس; translate raffic) | رفعك / رفس / رافس ; raffic |
| rafqua | رفقا | medium | 1 | female given | engines: engines split and neither top choice matches (input tools رافقوا; translate rafqua) | رافقوا / رفقة / رفقا ; rafqua |
| rechdebbine | رشدبين | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools رشدبن / رشديبن / رشدبنى; translate rechdebbine) | رشدبن / رشديبن / رشدبنى ; rechdebbine |
| risk | رزق | low | 1 | family | probably a slip for Rizk; engines: engines split and neither top choice matches (input tools ريسك; translate مخاطرة) | ريسك / رزق / رسك ; مخاطرة |
| robin | روبن | medium | 1 | male given | engines: engines split and neither top choice matches (input tools روبين; translate robin) | روبين / روبن / ربعن ; robin |
| roger | روجيه | medium | 1 | male given | engines: both engines prefer روجر | روجر / روجير / رجر ; روجر |
| roland | رولان | medium | 1 | male given | engines: both engines prefer رولاند | رولاند / رولانض / رولانذ ; رولاند |
| roukos | روكز | low | 1 | male given | Lebanese name Roukoz; engines: engines split and neither top choice matches (input tools رقص; translate روكوس) | رقص / روكس / ركس ; روكوس |
| sabella | صابيلا | low | 1 | male given | family name; reading uncertain; engines: no engine proposes this (input tools سبلة / سبيلا / سبلا; translate سابيلا) | سبلة / سبيلا / سبلا ; سابيلا |
| sadalla | سعدالله | medium | 1 | male given | engines: engines split and neither top choice matches (input tools سدل; translate سادالا) | سدل / صيدلة / سعدالله ; سادالا |
| saydee | سيدة | low | 1 | female given | probably a slip for Saydeh; engines: no engine proposes this (input tools سيدي / صعيدي / صيدي; translate saydee) | سيدي / صعيدي / صيدي ; saydee |
| senderosi | سندروسي | medium | 1 | male given | engines: no engine proposes this (input tools سندرس / سندرسى / سندرسي; translate senderosi) | سندرس / سندرسى / سندرسي ; senderosi |
| shaashouaa | شعشوعة | low | 1 | female given | old female name; engines: no engine proposes this (input tools شاشة / شاشا / شاشو; translate شاشوعاء) | شاشة / شاشا / شاشو ; شاشوعاء |
| shahhoud | شحود | low | 1 | male given | family name; reading uncertain; engines: engines split and neither top choice matches (input tools شهود; translate شاهد) | شهود / شاهد / شهد ; شاهد |
| shashouaa | شعشوعة | low | 1 | female given | old female name; engines: no engine proposes this (input tools شاشة / شاشا / صحصحوا; translate shashouaa) | شاشة / شاشا / صحصحوا ; shashouaa |
| stehan | اسطفان | low | 1 | male given | probably a slip for Stephan; engines: no engine proposes this (input tools سطحا / سطحين / ستحا; translate ستيفان) | سطحا / سطحين / ستحا ; ستيفان |
| suasne | سوسان | low | 1 | female given | probably a slip for Susane; old person; engines: no engine proposes this (input tools سوسن / سوسني / سأصنع; translate suasne) | سوسن / سوسني / سأصنع ; suasne |
| suat | سوات | low | 1 | male given | Turkish name; engines: engines split and neither top choice matches (input tools صوت; translate suat) | صوت / سات / سوت ; suat |
| sussane | سوزان | medium | 1 | female given | engines: engines split and neither top choice matches (input tools سوسن; translate سوسان) | سوسن / سوسان / سوزان ; سوسان |
| tahan | طحان | medium | 1 | family | engines: engines split and neither top choice matches (input tools طحن; translate الطحان) | طحن / تهان / تحن ; الطحان |
| taktouk | تقتوق | low | 1 | male given | male name; reading uncertain; engines: no engine proposes this (input tools طاقتك / طقطق / تكتك; translate taktouk) | طاقتك / طقطق / تكتك ; taktouk |
| taouk | طوق | medium | 1 | male given | engines: engines split and neither top choice matches (input tools توك; translate طاووق) | توك / طوق / توق ; طاووق |
| tehhan | طحان | medium | 1 | male given | engines: engines split and neither top choice matches (input tools طحن; translate تههان) | طحن / تهان / تحن ; تههان |
| terese | تريز | medium | 1 | female given | engines: no engine proposes this (input tools ترص / ترس / ترسي; translate تيريز) | ترص / ترس / ترسي ; تيريز |
| théa | تيا | medium | 1 | female given | engines: no engine proposes this (input tools ثéأ; translate ثيا) | ثéأ ; ثيا |
| theo | تيو | medium | 1 | male given | engines: no engine proposes this (input tools ذو / ث / ظ; translate ثيو) | ذو / ث / ظ ; ثيو |
| thereisa | تريزا | medium | 1 | female given | engines: no engine proposes this (input tools تحرص / تهرس / تحرس; translate تيريزا) | تحرص / تهرس / تحرس ; تيريزا |
| venise | فينيز | low | 1 | female given | female name; engines: no engine proposes this (input tools فنيس / فينيس / فنس; translate فينيس) | فنيس / فينيس / فنس ; فينيس |
| wadiaah | وديعة | medium | 1 | female given | engines: no engine proposes this (input tools ودعاه / وضاح / وداه; translate wadiaah) | ودعاه / وضاح / وداه ; wadiaah |
| wehbwh | وهبه | low | 1 | male given | typing slip for Wehbeh; engines: no engine proposes this (input tools وهبوه / وحبوه / وهبوح; translate com.wehbwh) | وهبوه / وحبوه / وهبوح ; com.wehbwh |
| windy | ويندي | medium | 1 | female given | engines: engines split and neither top choice matches (input tools وعندي; translate عاصف) | وعندي / ويندي / وندي ; عاصف |
| yashoua | يشوع | medium | 1 | family | engines: engines split and neither top choice matches (input tools يشوى; translate يشوا) | يشوى / يصحوا / يشوع ; يشوا |
| younen | يونان | low | 1 | male given | probably a slip for Younan; engines: no engine proposes this (input tools يون / يونين / يعون; translate يونين) | يون / يونين / يعون ; يونين |
| ytanious | طانيوس | low | 1 | male given | probably a slip for Tanious or Mtanious; engines: no engine proposes this (input tools يتنص / يتنس / يتنز; translate ytanious) | يتنص / يتنس / يتنز ; ytanious |
| yvone | ايفون | medium | 1 | female given | engines: no engine proposes this (input tools يفني / يفنى / يفن; translate yvone) | يفني / يفنى / يفن ; yvone |
| zablit | زبليط | low | 1 | male given | family name; engines: no engine proposes this (input tools ذبلت / ذابلة / ذابله; translate zablit) | ذبلت / ذابلة / ذابله ; zablit |
| zakko | زكو | low | 1 | family | family name; reading uncertain; engines: no engine proposes this (input tools ذاك / ذاقه / زق; translate زاكو) | ذاك / ذاقه / زق ; زاكو |

## 2. Titles and abbreviations inside names

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| abed | عبد | medium | 2 | male given | first half of "Abed Alahad" (عبد الاحد) | عبد / أبد / أبيض ; عابد |
| p.ibrahim | الخوري ابراهيم | medium | 1 | male given | P is Priest |  |
| the priest | الخوري | medium | 0 | phrase | "Hanna the Priest" read as حنا الخوري |  |

## 3. Western form or old Arabic form

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| david | دافيد | medium | 4 | male given | Lebanese modern form; could be داود | دافيد / دفيد / ديفيد ; ديفيد |
| rebekka | ريبيكا | medium | 4 | female given | modern people; the old form Rafka is رفقا | ربقة / ربك / ربكة ; ريبيكا |
| simon | سيمون | medium | 4 | male given, other | modern people; Semaan (سمعان) is kept separate | سيمون / ثيم / سمن ; سيمون |
| abraham | ابراهام | medium | 2 | male given | modern people (1990, 2013); the old form Ibrahim is ابراهيم | أبراهام / ابراهم / ابراهام ; ابراهيم |
| jacob | جاكوب | medium | 2 | other (later word of a person's own name), male given | modern people; the old form Yaacoub is يعقوب | جاكوب / جاسب / جيكوب ; يعقوب |
| mikel | ميكيل | medium | 2 | other (later word of a person's own name), male given | modern; spelled as pronounced | ميكل / معقل / ميكيل ; ميكيل |
| molka | مولكا | low | 2 | other (later word of a person's own name) | modern surname; reading uncertain | ملكا / ملكة / ملك ; مولكا |
| conar | كونار | low | 1 | other (later word of a person's own name) | modern name; reading uncertain | سونار / كنار / كونار ; كونار |
| elisson | اليسون | low | 1 | female given | modern name; reading uncertain | الإس / اليسون / إليس ; إليسون |
| flaumina | فلومينا | medium | 1 | other (later word of a person's own name) | Philomena | فلمين / فلاميني / فلمن ; فلومينا |
| habkouk | حبقوق | medium | 1 | male given | male name (Habakkuk) | حبقوق / حبكك / حبكق ; حبكوك |
| jayston | جايستون | low | 1 | male given | modern name; reading uncertain | جيست / جايزت / جيستن ; جايستون |
| khwan | خوان | medium | 1 | male given | Spanish Juan | خوان / خون / قهوان ; خوان |
| majdalina | مجدلينا | medium | 1 | female given | Magdalena | مجدلنا / مجدلنى / مجدلنة ; مجدلينا |
| melih | مليح | medium | 1 | male given | Turkish name Melih | مليح / ملح / معليه ; مليح |
| nayten | نايتن | low | 1 | male given | modern name; reading uncertain | نايت / نيت / نعيت ; نايتن |
| rassel | راسل | low | 1 | other (later word of a person's own name) | modern name; reading uncertain | راسل / رسل / رسيل ; راسيل |

## 4. Probable typing slips in the workbook (mapped to the intended name)

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| delger | دلجر | low | 1 | male given | probably a slip for Dagher (written "Delger/Dagher") | دلجر / دعلجر / دلغر ; ديلجر |
| ggerges | جرجس | medium | 1 | other | typing slip for Gerges | جرجس / جرجيس / جرجص ; جرجس |
| joseph.jabbour | جوزيف جبور | medium | 1 | male given | two names joined by a dot in the cell |  |
| william-kozhayia | وليم قزحيا | medium | 1 | male given | two names joined by a hyphen |  |

## 5. Uncertain male given names

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| mickel | ميكيل | medium | 8 | male given | alternate of Michel; spelled as pronounced | ميكل / ميكيل / مشكل ; ميكل |
| slon | سلون | low | 7 | male given | nickname (a note says it means Lion); reading uncertain | سلون / صل / سل ; slon |
| akrameh | عكرمة | low | 3 | male given | male name; reading uncertain | أكرمه / عكرمه / اكرمه ; عكرمة |
| sayed | سيد | medium | 3 | male given | male name | سيد / صيد / سعيد ; سيد |
| dada | دادا | low | 2 | male given, female given | pet name; reading uncertain | دادا / ضد / دادى ; دادا |
| freiz | فريز | medium | 2 | male given | male name | فريز / فرز / فريذ ; فريز |
| josef | جوزيف | medium | 2 | male given | same as Joseph | جوزيف / جوزف / جوسيف ; جوزيف |
| sabat | سابات | low | 2 | female given, male given | short form of Elisabet; reading uncertain | سبت / ثابت / سبات ; سابات |
| sabeh | صبح | low | 2 | male given | male name; could be صابح | صبح / سبه / صابه ; صباح |
| shehdallah | شهدالله | low | 2 | male given, other | male name; reading uncertain | شهدلله / شهدالله / شحدلله ; شهد الله |
| abdine | عابدين | medium | 1 | male given | family name | عابدين / أبدين / عبدين ; عابدين |
| alrouss | الروس | low | 1 | male given | family name; reading uncertain | الروس / الرؤس / الرس ; ألروس |
| alshakoush | الشاكوش | medium | 1 | male given | family name | الشاكوش / الشكش / الشقش ; الشاكوش |
| alzir | الزير | medium | 1 | male given | family name | الزير / الزر / الزعير ; الزير |
| an | آن | medium | 1 | male given | part of "Mary_An" | أن / عن / ان ; ان |
| anasio | اناسيو | low | 1 | male given | male name; reading uncertain | أنسي / أناسي / أنس ; أناسيو |
| chihda | شهدا | low | 1 | male given | alternate of Farid; reading uncertain | شهدا / شهد / شهدة ; com.chihda |
| dans | دانس | low | 1 | male given | unclear single-word name | دانس / دنس / دينس ; على الانترنت |
| degaule | ديغول | low | 1 | male given | male name; reading uncertain | دجال / دجل / ديجول ; ديغول |
| del | ديل | low | 1 | male given | part of "Maria Del Scolo Salinas" | دل / ضل / ديل ; ديل |
| demian | دميان | medium | 1 | male given | short form of Demianos | ضمن / دميان / ضمان ; دميان |
| diad | دياد | low | 1 | male given | male name; reading uncertain | ضد / ديد / ذياد ; دياد |
| dirl | ديرل | low | 1 | male given | male name; reading uncertain | ديرل / درل / ضرل ; ديرل |
| don | دون | low | 1 | male given | unclear name | دون / د / دن ; اِتَّشَح |
| georgeo | جورجيو | low | 1 | male given | male name; reading uncertain | جورج / جورجي / جورجيو ; جورجيو |
| gergi | جرجي | medium | 1 | male given | Lebanese pet form of Gerges | جرجي / جرج / غيرج ; gergi |
| ghamroun | غمرون | low | 1 | male given | male name; reading uncertain | غمرن / غامرن / غمرون ; غمرون |
| ghoro | غورو | low | 1 | male given | male name; reading uncertain | غوره / غره / غور ; غورو |
| hoelt | هولت | low | 1 | male given | foreign surname | حولت / حلت / هلت ; هولت |
| houwach | حواش | medium | 1 | male given | male name | هواش / حوش / حواسه ; حواش |
| jino | جينو | low | 1 | male given | male name; reading uncertain | جين / جينه / جنه ; جينو |
| kran | كران | low | 1 | male given | male name; reading uncertain | قران / قرن / قرآن ; كران |
| laba | لابا | low | 1 | male given | male name; reading uncertain | لبى / لابى / لبا ; لابا |
| malouch | ملوش | low | 1 | male given | alternate name; reading uncertain | مالوش / ملوكه / ملوش ; مالوش |
| maskineh | مسكينة | low | 1 | male given | nickname-like female name; reading uncertain | مسكينه / ماسكينه / مسكنه ; قناعة |
| maskinieh | مسكينة | low | 1 | male given | nickname-like female name; reading uncertain | مسكينه / ماسكينه / مسكنه ; ماسكينيه |
| mayez | مايز | low | 1 | male given | male name; reading uncertain | ميز / مايز / مييز ; مايز |
| mehebi | محبي | low | 1 | male given | family name; reading uncertain | محبي / محب / محبى ; mehebi |
| miekel | ميكيل | medium | 1 | male given | spelled as pronounced | ميكل / معقل / ميكيل ; ميكيل |
| mirkos | ميركوس | low | 1 | male given | male name; reading uncertain | مركز / مرقص / مرقس ; ميركوس |
| mourani | موراني | medium | 1 | male given | family name | موراني / موران / مرني ; موراني |
| naja | نجا | medium | 1 | male given | male name | نجا / ناجى / نجى ; ناجا |
| nakhel | نخل | medium | 1 | male given | same name as Nakhl | نخل / نخيل / نكحل ; نخل |
| nakhil | نخل | medium | 1 | male given | same name as Nakhl | نخيل / نخل / نكحل ; نخيل |
| neman | نعمان | medium | 1 | male given | male name | نعمان / نمن / نما ; نيمان |
| rassy | راسي | low | 1 | male given | family name; reading uncertain | راسي / رأسي / رصي ; خشن |
| rhody | رودي | low | 1 | male given | male name; reading uncertain | رحد / رحدى / رحض ; رودي |
| rivo | ريفو | low | 1 | male given | male name; reading uncertain | ريف / ريفه / ريفو ; ريفو |
| scolo | سكولو | low | 1 | male given | foreign surname | سكول / سكل / صكل ; سكولو |
| shamma | شما | low | 1 | male given | male name; reading uncertain | شما / شامة / شمة ; شما |
| tansa | طنسا | low | 1 | male given | same person as Tansi elsewhere; reading uncertain | تنسى / تنسا / تنس ; طنسا |
| zayzoun | زيزون | low | 1 | male given | male name; reading uncertain | زيزون / زيزوون / زيزن ; zaizoun |

## 6. Uncertain female given names

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| moura | مورا | low | 8 | female given | uncertain old female name | مرة / مورا / مورة ; مورا |
| manneh | منّة | low | 7 | female given, family | old female name, reading uncertain | منه / منح / مانه ; مانه |
| dibeh | ديبة | medium | 6 | female given | female form of Dib | ذيبه / دبه / دبح ; ديبة |
| almaza | الماظة | medium | 5 | female given | Lebanese female name (diamond) | لماذا / المزة / المعزة ; ألماظة |
| badra | بدرة | medium | 5 | female given | could be بدرا | بادرة / بدرا / بدرى ; بدرة |
| tarrouz | طروز | low | 5 | female given | old male name; reading uncertain | طرز / ترز / تروز ; طروز |
| wlina | ولينا | low | 5 | female given | female name, possibly a form of Youlina | ولينا / ولينة / ولنا ; ولينا |
| asma | اسما | medium | 4 | female given | Lebanese Christian form; Arabic standard is اسماء | أسما / أسمى / أسمة ; أسماء |
| atour | عطور | low | 4 | female given | female name; reading uncertain | عطور / أطور / عطر ; atour |
| july | جولي | medium | 4 | female given | female first name written July (Julie) | جولي / جلي / جيولي ; يوليو |
| kharma | خرما | low | 4 | female given | female name; reading uncertain | كحرمة / خرما / خرمة ; خرما |
| khazzoun | خزون | low | 4 | female given | female name; reading uncertain | خازن / خزن / خذون ; خزون |
| anjoul | انجول | low | 3 | female given | female name; reading uncertain | أنجل / انجل / نجول ; أنجول |
| hadla | هدلا | medium | 3 | female given | old female name | هدلا / هدلة / هدله ; هادلا |
| hbous | حبوس | low | 3 | female given | female name; reading uncertain | حبوس / حبس / هبس ; حبوس |
| kawn | كون | low | 3 | female given, family | female name; reading uncertain | كون / كاون / قون ; كاون |
| rahjeh | رهجة | low | 3 | female given | female name; reading uncertain | رهجه / رهجح / راحجه ; راجح |
| serrieh | سرية | medium | 3 | female given, family | female name | صريح / سريه / سريعه ; سريه |
| agnessa | اغنيسا | low | 2 | female given | female name, a form of Agnes | جنسى / جنس / جنسا ; أغنيسا |
| amaline | امالين | low | 2 | female given | female name; reading uncertain | أملين / عاملين / عملين ; أمالين |
| farfoura | فرفورة | medium | 2 | female given | old female name | فرفورة / فرفور / فرفوره ; فرفورة |
| harba | حربة | low | 2 | female given | female name; reading uncertain | هاربا / هاربة / حربا ; حربة |
| marroun | مارون | low | 2 | female given | recorded as a woman's name | مارون / مرون / ماريون ; كستنائي |
| nasta | ناستا | low | 2 | female given | female name; reading uncertain | نستا / نصت / نست ; ناستا |
| rafael | رافاييل | medium | 2 | female given, other (later word of a person's own name) | here a nun's name | رافال / رفال / رافايل ; رافائيل |
| ronza | رونزا | low | 2 | female given | female name; reading uncertain | رونزا / رونذا / رونزى ; رونزا |
| tarfa | طرفة | low | 2 | female given | female name; reading uncertain | طرفة / طرفا / طرف ; الطرفة |
| watfa | وطفا | medium | 2 | female given | old female name; also written وطفة | وطفا / وطفة / وطفى ; وطفا |
| zannouta | زنوطة | low | 2 | female given | old female name; reading uncertain | زنتا / زانت / زنت ; زنوطة |
| aaleh | عالية | low | 1 | female given | female name; reading uncertain | اله / آله / اليه ; عاليه |
| adma | ادما | medium | 1 | female given | female name | ادما / أدما / أدمى ; أدما |
| akleh | عاقلة | low | 1 | female given | same as Aakleh; reading uncertain | أكله / أقله / عقله ; أكلة |
| assy | آسي | low | 1 | female given | female name; reading uncertain | أسي / عاصي / عسي ; عاصي |
| azra | عذرا | medium | 1 | female given | same name as Adra | عذرا / أزرى / عزرا ; أزرا |
| baza | بازا | low | 1 | female given | female name; reading uncertain | بذا / باز / بزة ; بازا |
| beninda | بنيندا | low | 1 | female given | female name; reading uncertain | بنيندا / بنيندى / بنيندة ; com.beninda |
| carel | كاريل | low | 1 | female given | female name; reading uncertain | كارل / شارل / كاريل ; كاريل |
| chahda | شهدا | low | 1 | female given | female name; reading uncertain | شاهدة / شاهدا / شاهد ; شهدا |
| chehadieh | شحادية | medium | 1 | female given | female name | شهاده / شهده / شحاده ; شحادية |
| daniz | دانيز | low | 1 | female given | female name; reading uncertain | دنيز / دينز / دانيز ; دانيز |
| fahmeh | فهمة | medium | 1 | female given | female name | فاهمه / فهمه / فحمه ; فهمه |
| foula | فولا | low | 1 | female given | female name; reading uncertain | فولة / فولى / فولا ; فولة |
| ghorita | غوريتا | low | 1 | female given | female name; reading uncertain | غريتا / غريت / غرت ; غوريتا |
| ghoritta | غوريتا | low | 1 | female given | female name; reading uncertain | غريتا / غريت / غرت ; غوريتا |
| hajeh | حاجة | low | 1 | female given | female name; reading uncertain | حاجه / حجه / هاجه ; حاجه |
| hamlieh | حملية | low | 1 | female given | female name; reading uncertain | حمليه / حمله / حامله ; حملة |
| haney | هاني | low | 1 | female given | recorded as a woman; could be حنّة | هاني / هني / حني ; هاني |
| hosn | حسن | medium | 1 | female given | female name (husn) | حسن / حصن / حزن ; هوسن |
| hosney | حسني | medium | 1 | female given | female name | حسني / حصني / حزني ; حسني |
| housn | حسن | medium | 1 | female given | female name (husn) | حسن / حصن / حزن ; housn |
| housny | حسني | medium | 1 | female given | female name | حسني / حصني / حزني ; حسني |
| ikette | ايكيت | low | 1 | female given | female name; reading uncertain | عقت / اكت / إقطع ; إيكيت |
| jamic | جاميك | low | 1 | female given | unclear name | جميس / جمس / جمعك ; جاميك |
| kassemy | قاسمي | low | 1 | female given | female name; reading uncertain | قاسمي / قسمي / قاسم ; قاسمي |
| katar | قطر | low | 1 | female given | female name; reading uncertain | كتر / كتار / كاتر ; قطر |
| kattour | قطور | low | 1 | female given | female name; reading uncertain | قطر / كتور / قطور ; قطور |
| khzayeh | خزاية | low | 1 | female given | female name; reading uncertain | خذيه / خزيه / خزيح ; خزاية |
| lamita | لاميتا | low | 1 | female given | female name; reading uncertain | لاميتا / لميتا / لمتى ; لاميتا |
| liaane | ليان | medium | 1 | female given | female name | ليان / لان / لاني ; liaane |
| maeta | مايتا | low | 1 | female given | female name; reading uncertain | متى / ماتا / مات ; مايتا |
| mannouch | منوش | medium | 1 | female given | pet name | منوش / منوشه / منك ; مانوش |
| maouneh | معونة | medium | 1 | female given | female name | منه / مونه / منح ; معونة |
| masskineh | مسكينة | low | 1 | female given | nickname-like female name; reading uncertain | مسكينه / ماسكينه / مسكنه ; مسكينة |
| mersalleh | مرسالة | low | 1 | female given | female name; reading uncertain | مرسله / مرساله / مرسلح ; مرساله |
| messarrah | مسرة | medium | 1 | female given | female name | مسرح / مساره / مسارح ; مسرة |
| mirale | ميرال | low | 1 | female given | female name; reading uncertain | ميرال / ميرل / ميرآل ; ميرال |
| msarra | مسرة | medium | 1 | female given | female name | مصرى / مصر / مسارا ; مسرة |
| natelle | ناتيل | low | 1 | female given | female name; reading uncertain | نطل / نطلع / نطيل ; ناتيل |
| nitza | نيتزا | low | 1 | female given | female name; reading uncertain | نعتز / نعتذا / نعتذى ; نيتزا |
| oumaya | امية | medium | 1 | female given | female name | أمية / عمية / يومية ; أومايا |
| saidy | سعيدي | low | 1 | female given | female name; reading uncertain | سيدي / صعيدي / صيدي ; سعيدي |
| seera | سيرا | medium | 1 | female given | alternate of Sara | سيرة / سيرا / سيرى ; سيرا |
| selany | سيلاني | low | 1 | female given | female name; reading uncertain | سلني / سيلاني / سئلني ; سيلاني |
| walha | ولها | low | 1 | female given | female name; reading uncertain | ولها / والها / وله ; walha |
| zakhimeh | زخيمة | low | 1 | female given | female name; reading uncertain | زخمه / زخمح / ذخيمه ; زخيمة |
| zozanna | زوزانا | low | 1 | female given | foreign name | زوزنا / زوزنى / زوزنة ; زوزانا |

## 7. Uncertain family names

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| metrit | متريت | low | 2 | family | family name; reading uncertain | مطرية / مترعة / مطرت ; متريت |
| aflak | عفلق | low | 1 | family | family name; reading uncertain | أفلاك / عفلق / افلاك ; أفلاك |
| alghossein | الغصين | medium | 1 | family | family name | الغصين / الغصن / لغزين ; الغصين |
| alrazzi | الرزي | low | 1 | family | family name; reading uncertain | الرازي / الرز / الرازى ; الرازي |
| alsid | السيد | medium | 1 | family | family name | السيد / الصيد / ألسيد ; alsid |
| atik | عتيق | medium | 1 | family | family name | أطيق / عتيق / عتيك ; عتيق |
| bary | باري | low | 1 | family | surname; reading uncertain | بري / باري / برى ; باري |
| bella | بيلا | low | 1 | family | inside a note ("1952 -Bella") | باللى / باللة / بالله ; بيلا |
| harrak | حراك | low | 1 | family | family name; reading uncertain | حرق / حراك / حرك ; حراك |
| hlousakova | هلوساكوفا | low | 1 | family | foreign surname | هلوساكفا / هلوساقفا / هلوساكفى ; هلوساكوفا |
| jreidy | جريدي | medium | 1 | family | family name | جريدي / جريد / جرد ; jreidy |
| kassis | قسيس | medium | 1 | family | family name | قصص / قسيس / كاسيس ; قسيس |
| lakhr | لخر | low | 1 | family | unclear surname | لاخر / لآخر / لقهر ; لاخر |
| moussalem | مسلم | medium | 1 | family | family name (Moussallem) | مسلم / مسالم / مثلم ; مسلم |
| shawared | شوارد | low | 1 | family | family name; reading uncertain | شوارد / شورد / شاورد ; شاور |
| sreige | سريج | medium | 1 | family | family name | سريج / سرج / سريجى ; سريج |
| zeino | زينو | low | 1 | family | family name; reading uncertain | زينه / زين / زينو ; زينو |

## 8. Everything else medium or low

| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |
|---|---|---|---|---|---|---|
| bleu | بلو | low | 1 | other (later word of a person's own name) | part of "Molly_Bleu" | بل / بلو / بلي ; بلو |
| ghalioun | غليون | medium | 1 | other (later word of a person's own name) | nickname "Bou Ghalioun" (pipe man) | غليون / غالين / غالون ; غليون |
| jouane | جوان | low | 1 | other (later word of a person's own name) | male name; reading uncertain | جون / جوان / جعوان ; جوان |
| shon | شون | low | 1 | other (later word of a person's own name) | unclear ("Chned_shon") | شون / شن / ش ; شون |
| el heni | الهاني | low | 0 | phrase | surname El Heni; reading uncertain |  |

## 9. Words left without Arabic (120)

English words, abbreviations, places and dates that sit inside spouse cells as notes. Any name that contains one stays in Latin (87 spouse chips). The fix is in the data (move the note out of the S line) or in the code (strip them before lookup), not in the lexicon.

1958-beirout, 1960-beirut, 1987-rachiine, 1ibrahim, a, after, al, all, also, appointed, argentina, army, around, arrive, as, assigned, august, australia, australien, b, b1850, b1868, b1880, b1882, baptem, bcharreh, because, before, between, big, boy, by, called, census, char, consisted, corwatia, cousin, cousins, cousn, d, d:after, danianayoussef, daughter, dayrouna, death, descendants, descendents, divorsed, dr, e, el, emigrated, family, first, for, from, girl, girls, godmother, group, hanneh1841, he, her, his, i, in, is, kafarsaroun, karam1984, kefraya, kids, known, koubba, lebanon, man, many, marriage, mazraat, means, mentioning, mother, name, nivistannous, no, not, noted, nsw, nurse, of, oncle, or, pilot, pipe, poland, probably, r, r6, r87, recorded, returning, s1, she, strengh, the, they, to, trads, turkish, twins, usa, venezuella, village, violrtteyoussef, visited, was, without, woman, women, ww1
