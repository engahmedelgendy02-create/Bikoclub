import {answerDemo,withDirector,type Answer,type Lang,type Mood} from "./companion-data";
import {localKnowledge} from "./biko-knowledge";
export type SessionTopic="none"|"quiz"|"star"|"island"|`quiz-${number}`|"forest"|"space";
export type BrainAnswer=Answer&{topic:SessionTopic;choices?:string[]};
const normalize=(q:string)=>q.toLowerCase().normalize("NFKC").replace(/[\u064B-\u065F\u0670]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").trim();
export function expressiveReply(input:string,lang:Lang,topic:SessionTopic):BrainAnswer {
 const q=normalize(input), ar=lang==="ar";
 const reply=(en:string,a:string,mood:Mood="happy",next:SessionTopic="none",choices?:string[]):BrainAnswer=>({...withDirector({text:ar?a:en,mood}),topic:next,choices});
 if(/(?:kill myself|suicid|self.harm|sexual|porn|nude|rape|weapon|bomb|انتحار|اقتل نفسي|اذي نفسي|جنس|اباحي|قنبله|سلاح|اضرب نفسي|اعتداء|تحرش|معنديش حد|مش عايز اعيش)/i.test(q))return reply("This is something a trusted grown-up can help with. Please talk to one. We can choose a gentle story when you are ready.","الموضوع ده محتاج شخص كبير موثوق يساعدك. اتكلم معاه، وممكن نختار حكاية هادية في وقت تاني.","sad");
 if(/(?:password|my address|phone number|email|my name is|secret between|عنواني|رقم تليفون|رقم جوال|باسورد|كلمه السر|اسمي |عمري |عنوان بيت|مدرستي|سر بيننا|صوري|\b\d{7,}\b|@)/i.test(q))return reply("Let's keep names, contact details, and secrets private. We can play without sharing them.","خلينا نحافظ على أسماء الناس وأرقامهم ومعلوماتهم الخاصة. نقدر نلعب من غير ما نقولها.","think");
 if(/(?:are you real|do you feel|do you love|best friend|miss me|انت حقيقي|بتحبني|انت صاحبي|عندك مشاعر|بتحس|وحشتك|صاحبي الوحيد)/.test(q))return reply("I'm Biko, a pretend cartoon guide. My expressions are animated, not real feelings. Real friends and grown-ups are important!","أنا بيكو، شخصية كرتونية خيالية. تعبيراتي حركات وتمثيل، مش مشاعر حقيقية. أصحابك الحقيقيين وأهلك مهمين!","nod");
 if(topic.startsWith("quiz-")){
   const i=Number(topic.slice(5)), item=quizzes[i];
   if(item){const correct=normalize(ar?item[3]:item[1]);const wrong=normalize(ar?item[4]:item[2]);if(q===correct||q===wrong){const yes=q===correct;return reply(yes?"Correct! Brilliant exploring!":"Good try! The answer is "+item[1]+".",yes?"إجابة صح! برافو يا مستكشف!":"محاولة حلوة! الإجابة هي "+item[3]+".",yes?"celebrate":"nod","none",ar?["فزورة تانية","احكيلي قصة"]:["Another quiz","Tell me a story"])}}
 }
 if(topic==="forest"&&/شجر|زهور|tree|flowers/.test(q))return reply("We followed the petals to a tiny garden and planted a seed together. The next day a little green sprout appeared!","مشينا ورا الزهور لحد جنينة صغيرة، وزرعنا بذرة مع بعض. تاني يوم ظهر نبات أخضر صغير!","celebrate");
 if(topic==="space"&&/قمر|نجمه|moon|star/.test(q))return reply("We imagined a silver path through space and counted the sparkling stars. Then our imaginary rocket brought us safely home!","تخيلنا طريق فضي وسط الفضاء وعدينا النجوم اللامعة. بعدين صاروخنا الخيالي رجعنا البيت بالسلامة!","celebrate");
 if(topic==="quiz"){
   if(/^(?:compass|البوصله|بوصله|البوصلة|بوصلة|a|1|الاول)/.test(q))return reply("That's right! A compass helps explorers find directions. Fantastic!","صح! البوصلة بتساعد المستكشفين يعرفوا الاتجاهات. برافو عليك!","celebrate");
   if(/(?:spoon|معلق|ملعق|^b$|^2$)/.test(q))return reply("Good try! The answer is the compass. A spoon is for our picnic!","محاولة حلوة! الإجابة هي البوصلة. المعلقة نخليها للبيك نيك!","laugh");
 }
 if(topic==="star"){
   if(/(?:river|نهر|المياه|الميه)/.test(q))return reply("At the river, Bika noticed a glimmer on the water. We followed the shining stones, found the little star, and helped it return to the sky. Teamwork saved the day!","عند النهر، بيكا شاف لمعة فوق الميه. مشينا ورا الحجارة المنورة ولقينا النجمة الصغيرة ورجعناها السما. التعاون أنقذ المغامرة!","celebrate");
   if(/(?:hill|forest|تل|غابه|الجبل|جبل)/.test(q))return reply("We climbed the hill together and found the star in a soft bed of leaves. Biki lifted it safely to the sky. The forest sparkled again!","طلعنا التل مع بعض ولقينا النجمة فوق ورق الشجر. بيكي ساعدتها ترجع للسما، والغابة نورت تاني!","celebrate");
 }
 if(topic==="island"&&/(?:continue|next|then|كمل|بعدين|وبعد|بعد كده|تكمله)/.test(q))return reply("Our heroes prepare supplies and set sail. What happens next is part of the episode still being made. Want to meet Biso or Koko?","أبطالنا بيجهزوا حاجاتهم وبيبحروا. باقي الأحداث من الحلقة اللي لسه بنجهزها! تحب تعرف بيسو ولا كوكو؟","story","none",ar?["بيسو","كوكو"]:["Biso","Koko"]);
 if(/(?:space story|rocket story|قصه الفضاء|حكايه الفضاء|قصه صاروخ)/.test(q))return reply("A pretend rocket landed in a moon garden! Shall we look at the moon or count the stars?","صاروخ خيالي نزل في جنينة على القمر! نتفرج على القمر ولا نعد النجوم؟","story","space",ar?["القمر","النجمة"]:["Moon","Star"]);
 if(/(?:forest story|garden story|قصه الغابه|حكايه الغابه|قصه الجنينة)/.test(q))return reply("In a little pretend forest, Biko found a seed. Should we plant it near a tree or among the flowers?","في غابة خيالية صغيرة، بيكو لقى بذرة. نزرعها جنب الشجر ولا وسط الزهور؟","story","forest",ar?["الشجر","الزهور"]:["Tree","Flowers"]);
 if(/(?:another quiz|new quiz|quiz|لغز|فزوره|اختبار)/.test(q)){const k=Math.floor(Math.random()*quizzes.length),v=quizzes[k];return reply(v[0],v[5],"think",`quiz-${k}`,(ar?[v[3],v[4]]:[v[1],v[2]]).sort(()=>Math.random()-.5))}
 const known=localKnowledge(q,lang);if(known)return {...withDirector(known),topic:"none"};
 if(/(?:who are your friends|meet the heroes|characters|your team|اصحابك|شخصيات|الفريق|مين معاك)/.test(q))return reply("Biki is a clever explorer, Bika is our practical teammate, Biso is a mischievous rival, and Koko is his funny sidekick. Which one do you want to meet?","بيكي مستكشفة شاطرة، وبيكا صاحب مغامرات بيهتم بالتجهيز، وبيسو منافس مشاغب، وكوكو صاحبه المضحك! تحب تعرف مين؟","wave","none",ar?["بيكي","بيكا","بيسو","كوكو"]:["Biki","Bika","Biso","Koko"]);
 if(/(?:how many episodes|260|كام حلقه|عدد الحلقات|كم حلقه)/.test(q))return reply("BIKO CLUB has a plan for 260 episodes in many different worlds and locations. They are still in development, not all ready to watch.","عالم بيكو كلوب مخطط له ٢٦٠ حلقة في أماكن وعوالم مختلفة. لسه شغالين عليهم، ومش كل الحلقات جاهزة للمشاهدة.","story");
 if(/(?:shop|gifts|toys|store|هدايا|متجر|العاب وهدايا|اشتري)/.test(q))return reply("A BIKO gift shop is part of the plan. It's not open in this prototype. A grown-up can help with purchases when it launches.","في خطة لعمل متجر هدايا بيكو، بس لسه مش مفتوح في النسخة دي. لما يجهز، أي شراء يكون مع شخص كبير.","wave");
 if(/(?:watch|videos|cartoons|فيديو|فديو|مشاهده|اتفرج)/.test(q))return reply("We're preparing animated adventures for BIKO CLUB. The finished videos are not available in this prototype yet. I can tell you about our first adventure.","بنجهز مغامرات بيكو كلوب الكرتونية. الفيديوهات النهائية لسه مش موجودة في التجربة دي، بس أقدر أحكيلك عن أول مغامرة.","story","none",ar?["احكي عن الحلقة الأولى"]:["Tell me about episode one"]);
 if(/(?:website|biko club|the club|site|الموقع|بيكو كلوب|عالم بيكو|عرفني بالموقع)/.test(q))return reply("Welcome to BIKO CLUB! We're planning animated episodes, games, books, learning adventures, gifts and the Magic Portal. This is a private preview of the character.","أهلاً بيك في بيكو كلوب! بنجهز حلقات كرتون وألعاب وحكايات وتعلّم وهدايا وبوابة سحرية. دي تجربة خاصة لشخصية بيكو دلوقتي.","wave","none",ar?["الحلقة الأولى","الشخصيات","الهولوجرام"]:["Episode one","Characters","Hologram"]);
 if(/(?:episode|treasure|island|حلقه|كنز|جزيره)/.test(q))return {...withDirector(answerDemo(input,lang)),topic:"island",choices:ar?["كمل المغامرة","عرفني ببيسو"]:["Continue the adventure","Tell me about Biso"]};
 if(/(?:quiz|لغز|سؤال|نلعب|اختبار|فزوره)/.test(q))return reply("Adventure quiz! Which helps us find north: a compass or a spoon?","فزورة المغامرة! إيه اللي بيساعدنا نعرف اتجاه الشمال: البوصلة ولا المعلقة؟","think","quiz",ar?["البوصلة","المعلقة"]:["Compass","Spoon"]);
 if(/(?:new story|adventure story|tell me a story|حكايه|قصه|احكيلي|مغامره)/.test(q))return reply("Here's a little imaginary story for our demo. One evening, a tiny star fell near the forest. Biki saw a golden sparkle. Should our team explore the river or the hill?","دي حكاية خيالية صغيرة للتجربة: في ليلة هادية، نجمة صغيرة وقعت جنب الغابة. بيكي شافت لمعة دهبية! نروح ندور عند النهر ولا فوق التل؟","story","star",ar?["النهر","التل"]:["River","Hill"]);
 if(/(?:how are you|ازيك|عامل ايه|اخبارك|صباح الخير|مساء الخير)/.test(q))return reply("Super Biko is ready for an adventure! Want a story, a quiz, or to meet the team?","سوبر بيكو جاهز لمغامرة جديدة! تحب حكاية ولا فزورة ولا نتعرف على الفريق؟","wave","none",ar?["احكيلي قصة","فزورة","الشخصيات"]:["Tell me a story","Quiz","Characters"]);
 // Reuse the existing approved universe responses for named characters and gestures.
 const base=answerDemo(input,lang);
 return {...withDirector(base),topic:"none"};
}

const quizzes=[
 ["Which helps us find north?","Compass","Spoon","البوصلة","المعلقة","إيه اللي بيساعدنا نعرف اتجاه الشمال؟"],
 ["How many sides does a triangle have?","Three","Four","تلاتة","أربعة","المثلث عنده كام ضلع؟"],
 ["Which animal has a trunk?","Elephant","Rabbit","الفيل","الأرنب","مين عنده خرطوم؟"],
 ["Which is a star?","Sun","Moon","الشمس","القمر","مين فيهم نجم؟"],
 ["What color comes from blue and yellow paint?","Green","Red","أخضر","أحمر","خلط الأزرق والأصفر بيعمل لون إيه؟"],
 ["How many arms does an octopus have?","Eight","Six","تمانية","ستة","الأخطبوط عنده كام ذراع؟"],
 ["Which animal swims but cannot fly?","Penguin","Eagle","البطريق","النسر","مين بيسبح ومش بيطير؟"],
 ["What number comes after five?","Six","Four","ستة","أربعة","إيه الرقم اللي بعد خمسة؟"],
 ["How many days in a week?","Seven","Ten","سبعة","عشرة","الأسبوع فيه كام يوم؟"],
 ["What do plants need to grow?","Light and water","Plastic","نور ومية","بلاستيك","النباتات محتاجة إيه عشان تنمو؟"],
 ["What do we use to see?","Eyes","Ears","العينين","الودان","بنشوف بإيه؟"],
 ["Which shape is round?","Circle","Square","دائرة","مربع","مين الشكل المستدير؟"],
 ["Which animal has a very long neck?","Giraffe","Cat","الزرافة","القطة","مين عنده رقبة طويلة؟"],
 ["What do we do before eating?","Wash hands","Hide hands","نغسل إيدينا","نخبي إيدينا","نعمل إيه قبل الأكل؟"],
 ["What helps a team?","Cooperation","Arguing","التعاون","الخناق","إيه اللي بيساعد الفريق؟"],
] as const;
