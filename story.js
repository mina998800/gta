export const NAMES = {
  narr: ['الراوي', 'Narrator'], kero: ['كيرو', 'Kero'], saber: ['عم صابر', 'Grandpa Saber'], mona: ['أبلة منى', 'Miss Mona'],
  mostafa: ['الظابط مصطفى', 'Officer Mostafa'], kamal: ['الأسطى كمال', 'Usta Kamal'], thief: ['اللص', 'The Thief'], cust: ['الزبون', 'The customer']
};
// voice per speaker: edge voice, pitch, rate (Egyptian Arabic neural voices); English voices for the EN toggle
export const VOICES = {
  narr: { ar: ['ar-EG-ShakirNeural', '-5Hz', '-5%'], en: ['en-US-GuyNeural', '-5Hz', '-5%'] },
  kero: { ar: ['ar-EG-ShakirNeural', '+40Hz', '+5%'], en: ['en-US-AnaNeural', '+0Hz', '+5%'] },
  saber: { ar: ['ar-EG-ShakirNeural', '-25Hz', '-12%'], en: ['en-US-ChristopherNeural', '-10Hz', '-10%'] },
  mona: { ar: ['ar-EG-SalmaNeural', '+0Hz', '+0%'], en: ['en-US-JennyNeural', '+0Hz', '+0%'] },
  mostafa: { ar: ['ar-EG-ShakirNeural', '-12Hz', '+8%'], en: ['en-US-GuyNeural', '-8Hz', '+5%'] },
  kamal: { ar: ['ar-EG-ShakirNeural', '+8Hz', '+0%'], en: ['en-US-EricNeural', '+0Hz', '+0%'] },
  thief: { ar: ['ar-EG-ShakirNeural', '+15Hz', '+18%'], en: ['en-US-RogerNeural', '+5Hz', '+15%'] },
  cust: { ar: ['ar-EG-SalmaNeural', '-10Hz', '+0%'], en: ['en-US-AriaNeural', '+0Hz', '+0%'] }
};
export const INTRO = [
  ['narr', 'القاهرة... أم الدنيا. مدينة عمرها آلاف السنين، والحكايات فيها عمرها ما بتخلص.', 'Cairo, mother of the world. A city thousands of years old, and its stories never end.'],
  ['narr', 'على النيل المراكب الشراعية ماشية بهدوء، وبرج القاهرة واقف شايف كل حاجة.', 'On the Nile the sailboats drift by, and the Cairo Tower watches over everything.'],
  ['narr', 'وفي حارة من حواري وسط البلد، عايش كيرو، ولد شجاع وذكي، مع جده عم صابر.', 'In a little street downtown lives Kero, a brave and clever boy, with his grandfather Saber.'],
  ['narr', 'عند عم صابر سر قديم. جعران من الدهب، ورثه من أجداده من آلاف السنين.', 'Grandpa Saber keeps an old secret: a golden scarab, passed down from ancestors thousands of years ago.'],
  ['narr', 'لكن في ليلة... الجعران اتسرق! واللص هرب في شوارع القاهرة.', 'But one night... the scarab was stolen! And the thief ran off into the streets of Cairo.'],
  ['narr', 'دلوقتي جه دور كيرو. من رمسيس للكورنيش، ومن العباسية لشبرا، لحد الأهرامات. يلا نبدأ المغامرة!', "Now it's Kero's turn. From Ramses to the Corniche, from Abbasia to Shubra, all the way to the Pyramids. Let the adventure begin!"]
];
export const STORY = [
  { pre: [
    ['saber', 'يا كيرو! الجعران الدهب بتاع العيلة اتسرق من البيت! ده اللي جدك الكبير سابه لنا.', 'Kero! The golden scarab of our family was stolen from the house! Your great-grandfather left it to us.'],
    ['kero', 'متقلقش يا جدو، أنا هلاقيه. هاخد تاكسيك وألف القاهرة كلها لو لزم.', "Don't worry grandpa, I'll find it. I'll take your taxi and search all of Cairo if I have to."],
    ['saber', 'اركب أي عربية قدام البيت. كل اللي فاكره إن اللص كان رايح ناحية رمسيس.', 'Hop in any car outside. All I remember is that the thief headed toward Ramses.']], mid: [], post: [] },
  { pre: [['saber', 'سمعت إن أبلة منى من المتحف المصري واقفة في محطة رمسيس. هي شافت اللص!', 'I heard Miss Mona from the Egyptian Museum is at Ramses station. She saw the thief!']],
    mid: [['mona', 'صباح الخير يا كيرو! أنا شفت اللص وهو ماسك جعران دهب. وصلني المتحف الأول وأقولك كل حاجة.', 'Good morning Kero! I saw the thief holding a golden scarab. Take me to the museum first and I will tell you everything.']],
    post: [['mona', 'الجعران ده مفتاح لحاجة كبيرة عند الأهرامات. اللص هرب ناحية العباسية. الظابط مصطفى هيساعدك.', 'That scarab is the key to something big at the Pyramids. The thief ran toward Abbasia. Officer Mostafa will help you.'],
    ['mona', 'بس لازم توصل له الخبر بسرعة على الكورنيش!', 'But you must get the news to him fast along the Corniche!']] },
  { pre: [['mostafa', 'كيرو؟ أنا الظابط مصطفى. هتلاقيني على أول الكورنيش في المعادي. الوقت بيجري!', 'Kero? Officer Mostafa here. Meet me at the start of the Corniche in Maadi. Time is ticking!']], mid: [],
    post: [['mostafa', 'برافو يا كيرو! أنا عارف مكان اللص: في العباسية. تعالى نمسكه سوا.', "Bravo Kero! I know where the thief is: Abbasia. Let's catch him together."]] },
  { pre: [], mid: [['mostafa', 'ده هو! اللص على الموتوسيكل! اطلع وراه يا كيرو، وعربيات الشرطة هتحاصره!', "That's him! The thief on the bike! Go after him Kero, our police cars will box him in!"], ['thief', 'مش هتمسكوني!', "You won't catch me!"]],
    post: [['thief', 'خلاص خلاص! الجعران مش معايا، أنا سلمته لواحد في شبرا!', "OK OK! I don't have the scarab, I gave it to a man in Shubra!"],
    ['mostafa', 'الشرطة هتتصرف معاه. روح شبرا يا كيرو. الأسطى كمال هو اللي هيدلك.', 'The police will handle him. Go to Shubra Kero. Usta Kamal will point the way.']] },
  { pre: [], mid: [['kamal', 'أهلا يا كيرو! الطلب ده لزبون في شبرا. هو اللي معاه الجعران، وهيديهولك لو وصلته الكشري سخن.', 'Hey Kero! This order is for a customer in Shubra. He has the scarab, and will give it to you if you bring the koshary hot.']],
    post: [['cust', 'شكرا يا بطل! الجعران كان أمانة عندي عشانك. وفيه ورقة جواه، خد بالك منها.', 'Thanks hero! I kept the scarab safe for you. There is a note inside, take care of it.'],
    ['kero', 'ورقة؟ مكتوب فيها: اللي يلف الدائري يلاقي الطريق للبرج.', 'A note? It says: whoever circles the Ring Road finds the way to the Tower.']] },
  { pre: [], mid: [], post: [['kero', 'فيه علامة محفورة هنا على الطريق: برج! الورقة بتقول الجعران يتحط على البرج.', 'There is a mark carved here on the road: a tower! The note says the scarab belongs at the Tower.']] },
  { pre: [], mid: [], post: [['mostafa', 'كيرو! الجعران ده كان في العيلة من آلاف السنين. والخريطة اللي جواه بتقول: عند أبو الهول.', 'Kero! This scarab has been in your family for ages. The map inside says: at the Sphinx.'],
    ['kero', 'يلا على الأهرامات!', "Let's go to the Pyramids!"]] },
  { pre: [], mid: [], post: [['saber', 'كيرو، مش مصدق عينيا، لقيت الكنز الصغير اللي كان مستخبي عند أبو الهول، دي هدية الأجداد للعيلة كلها.', 'Kero! I cannot believe my eyes! You found the little treasure hidden at the Sphinx! A gift from the ancestors for the whole family.'],
    ['kero', 'الحمد لله يا جدو. والقاهرة لسه فيها حكايات كتير، وبعدها بلاد تانية!', 'Thank God grandpa. Cairo still has many stories, and then other countries!'],
    ['narr', 'وهكذا خلص الفصل الأول من مغامرات كيرو. والحكاية لسه مكملة.', "And so ends the first chapter of Kero's adventures. The story goes on."]] }
];
export function allLines() {
  const out = [];
  INTRO.forEach((l, k) => out.push({ id: 'i' + k, s: l[0], ar: l[1], en: l[2] }));
  STORY.forEach((m, mi) => ['pre', 'mid', 'post'].forEach(kind => m[kind].forEach((l, k) => out.push({ id: 'm' + mi + kind + k, s: l[0], ar: l[1], en: l[2] }))));
  return out;
}
