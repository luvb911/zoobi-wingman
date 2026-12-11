-- Replaces the first pickup library.
--
-- The first set was written like template output ("smile > coffee", "whole day
-- with you"), which is exactly the cheap internet-line feeling ZOOBI is supposed
-- to avoid. This set is built on specifics instead: data packs, typing
-- indicators, load shedding, momo orders, story replies, the third draft of a
-- message nobody sent. Specific and self-aware reads as a real person; generic
-- compliments read as a bot.
--
-- Re-runnable: the old rows are removed first, then this set is upserted.

delete from public.pickup_lines;

insert into public.pickup_lines (language, category, line, angle) values
-- Nepanglish · funny
('nepanglish', 'funny', 'mero crush list ma timi first chau, tara list ma ek jana matra chha', 'short list'),
('nepanglish', 'funny', 'timlai date ma sodhna 4 din soche, 3 din ta timro profile herdai bitaye', 'four days'),
('nepanglish', 'funny', 'mero wifi slow chha tara timro message 1 second ma aucha, k ho yo fast lane', 'fast lane'),
('nepanglish', 'funny', 'sathi bhanchan ma flirt ramro garchhu, tara timi agadi ma typo matra garchhu', 'typo mode'),
('nepanglish', 'funny', 'timlai pahilo choti dekhda "k gardai chau" sodhne himmat bhayena, aaja bhayi', 'finally brave'),
('nepanglish', 'funny', 'timro DM ma 3 choti hey lekhne soche, 3 choti delete gare, yo chahi send', 'third draft'),
('nepanglish', 'funny', 'timro story herda mero data sakiyo, NTC lai dosh dinchhu ki timlai', 'data gone'),
('nepanglish', 'funny', 'ma momo ko 10 plate khanchu, tara timro message ko agadi mero bhok harayo', 'momo vs you'),
-- Nepanglish · flirty
('nepanglish', 'flirty', 'timro story ma tyo haso chha, tyo haso ko owner khojdai chhu', 'owner search'),
('nepanglish', 'flirty', 'timro naam sochera maile momo ko order birsen, serious side effect', 'name effect'),
('nepanglish', 'flirty', 'chat ma ma bold chhu, samunna ma timro aankha herna pani sakdina', 'chat vs real'),
('nepanglish', 'flirty', 'typing dekhda mero heart beat 120, doctor lai bhanchu ki narakhnu', 'typing effect'),
('nepanglish', 'flirty', 'ek chiya, dui kura, tin ghanta — time birsinchhu, timlai birsinna', 'three hours'),
('nepanglish', 'flirty', 'timlai date ma lage, tara pahila sodhchhu: timi "kai chhaina" bhanne hoina?', 'pre-asked'),
('nepanglish', 'flirty', 'timro satma basda mero phone pani boring lagcha, jealous ho ki', 'phone jealous'),
('nepanglish', 'flirty', 'bholi bhanera 3 din bho, aaja "aaja" bhandai chhu, promise', 'today for real'),
-- Nepanglish · cute
('nepanglish', 'cute', 'bihana uthne bitikkai timro story herchhu, coffee pachhi', 'morning order'),
('nepanglish', 'cute', 'timro naam mero phone ko favorite ma chha, sathi hoina, favorite', 'favorite'),
('nepanglish', 'cute', 'aaja mausam ramro chha, timro satma ghumna paaye din pura huncha', 'weather invite'),
('nepanglish', 'cute', 'timro ek "hmm" le mero pura din bancha, k ho yo power', 'hmm power'),
('nepanglish', 'cute', 'bhok lagyo bhanne bittikai ma momo lyaidinchu, sakkali', 'momo delivery'),
('nepanglish', 'cute', 'bihana ko message pathaunu chha, tara disturb garchhu ki bhayera rokichhu', 'timid morning'),
('nepanglish', 'cute', 'timro kura sunna ma time birsinchhu, phone ko battery le samjhauncha', 'battery knows'),
('nepanglish', 'cute', 'timlai ghumna lagna man chha, pahila timro schedule dinus', 'ask schedule'),
-- Nepanglish · bold
('nepanglish', 'bold', 'ma sidha bhanchhu: timlai date ma lagchhu. na bhanne swatantra chha, tara sodhdai chhu', 'asked for real'),
('nepanglish', 'bold', 'timro number deu, ma 3 din ma message garchhu, tyo maile bhaneko ho', 'three days'),
('nepanglish', 'bold', 'ma impress garna nachhinchu, tara timro din ramro banauna sakchhu', 'no dance'),
('nepanglish', 'bold', 'timro personality ma faseko chhu, ani ma escape garna chahanna', 'no escape'),
('nepanglish', 'bold', 'bholi 6 baje, thau timro choice, ma time ma aauchhu', 'fixed plan'),
('nepanglish', 'bold', 'ma "kai chhaina" bhandina, malai timi man parcha', 'no filter'),
('nepanglish', 'bold', 'timro reply ma "haha" matra aayo bhane ma line ma lagchhu, warn gardai chhu', 'fair warning'),
('nepanglish', 'bold', 'ma timro lagi available chhu, aaja bata hoina, pahila bata', 'always was'),
-- Nepanglish · smooth
('nepanglish', 'smooth', 'timro kura ma depth chha, yo Nepal ma durlabh chha', 'rare depth'),
('nepanglish', 'smooth', 'timlai impress garne try gardina, timro din ramro banaune try garchhu', 'day not ego'),
('nepanglish', 'smooth', 'timro satma chup basda pani kura huncha, tyo kura mitho huncha', 'silent talk'),
('nepanglish', 'smooth', 'timro energy le mero lazy Sunday pani active banaucha', 'sunday fix'),
('nepanglish', 'smooth', 'timro kura garda ghadi lai dosh dinchhu, time ko hisab rahena', 'clock blamed'),
('nepanglish', 'smooth', 'ma "hey" bhandina, timro din kasto bhayo sodhchhu', 'better opener'),
('nepanglish', 'smooth', 'chahiyeko bela ma chhu bhandai basna pardaina, dekhaidinchu', 'show not tell'),
('nepanglish', 'smooth', 'timro satma ghumna plan chahidaina, hidna thalyo bhane pugcha', 'no plan'),
-- Nepanglish · instagram
('nepanglish', 'instagram', 'story ko tyo chiya le malai invite gareko jasto lagyo, ma aaudai chhu', 'tea invite'),
('nepanglish', 'instagram', 'yo thau kun ho? ma pani ghumna man chha, guide chahiyo', 'guide request'),
('nepanglish', 'instagram', 'timro playlist share gara na, ma kaan dhoye tayar chhu', 'playlist please'),
('nepanglish', 'instagram', 'story ma timro shadow matra chha, face pani dekhaunu na', 'shadow tease'),
('nepanglish', 'instagram', 'caption le bhanda timro smile le dherai bhancha', 'caption vs smile'),
('nepanglish', 'instagram', 'story reply gare timi reply garchhau? ma risk linchu', 'taking a risk'),
('nepanglish', 'instagram', 'tyo momo ko plate ma dui wota thiyo, ma euta linna aayeko', 'momo thief'),
('nepanglish', 'instagram', 'timi tyo thau ma chhau, ma pani pugdai chhu, coincidence bhanera nachhadnu', 'not chance'),
-- Hindi-English · funny
('hindi_english', 'funny', 'mera crush list mein tum first ho, par list mein sirf ek hi naam hai', 'short list'),
('hindi_english', 'funny', 'tumse date maangne ke liye 4 din socha, 3 din tumhara profile dekhne mein gaya', 'four days'),
('hindi_english', 'funny', 'mera wifi slow hai par tumhara message 1 second mein aata hai, yeh fast lane kya hai', 'fast lane'),
('hindi_english', 'funny', 'dost kehte hain main flirt achha karta hoon, par tumhare saamne sirf typo', 'typo mode'),
('hindi_english', 'funny', 'tumhe pehli baar dekha to "kya kar rahi ho" poochhne himmat nahi hui, aaj hui', 'finally brave'),
('hindi_english', 'funny', 'tumhare DM mein 3 baar hey likha, 3 baar delete kiya, yeh wala send', 'third draft'),
-- Hindi-English · flirty
('hindi_english', 'flirty', 'tumhari story wali smile ka owner dhoondh raha hoon', 'owner search'),
('hindi_english', 'flirty', 'tumhara naam soch ke maine momo ka order bhula diya, serious side effect', 'name effect'),
('hindi_english', 'flirty', 'chat mein main bold hoon, saamne tumhari aankhon mein dekh bhi nahi sakta', 'chat vs real'),
('hindi_english', 'flirty', 'typing dekh ke mera heart beat 120, doctor ko bataun bhi ya nahi', 'typing effect'),
('hindi_english', 'flirty', 'ek chai, do baatein, teen ghante, time bhool jata hoon tumhe nahi', 'three hours'),
('hindi_english', 'flirty', 'tumhare saath baith ke mera phone bhi boring lagta hai, jealous hai shayad', 'phone jealous'),
-- Hindi-English · cute
('hindi_english', 'cute', 'subah uth ke pehle tumhari story dekhta hoon, coffee baad mein', 'morning order'),
('hindi_english', 'cute', 'tumhara naam mere phone ke favourite mein hai, dost nahi, favourite', 'favourite'),
('hindi_english', 'cute', 'aaj mausam achha hai, tumhare saath ghoom sake to din poora ho', 'weather invite'),
('hindi_english', 'cute', 'tumhara ek "hmm" mera poora din bana deta hai, yeh power kahan se aayi', 'hmm power'),
('hindi_english', 'cute', 'sabse pehle tumhe message karna hai, par disturb karunga soch ke ruk jata hoon', 'timid morning'),
('hindi_english', 'cute', 'tumhari baat sunte hue phone ki battery batati hai time kitna gaya', 'battery knows'),
-- Hindi-English · bold
('hindi_english', 'bold', 'seedha bol raha hoon: tumhare saath date chahiye. na bolne ka haq hai, phir bhi poochh raha hoon', 'asked for real'),
('hindi_english', 'bold', 'tumhara number do, main 3 din mein message karunga, woh mera waada hai', 'three days'),
('hindi_english', 'bold', 'main impress karne ke liye dance nahi karta, tumhara din bana sakta hoon', 'no dance'),
('hindi_english', 'bold', 'tumhari personality mein phans gaya hoon, aur bachna nahi chahta', 'no escape'),
('hindi_english', 'bold', 'kal 6 baje, jagah tumhari marzi, main time pe pahunchunga', 'fixed plan'),
('hindi_english', 'bold', 'main "kuch nahi" nahi bolta, mujhe tum pasand ho', 'no filter'),
-- Hindi-English · smooth
('hindi_english', 'smooth', 'tumhari baat mein depth hai, yeh Nepal mein rare hai', 'rare depth'),
('hindi_english', 'smooth', 'impress karne ki koshish nahi karta, tumhara din achha karne ki karta hoon', 'day not ego'),
('hindi_english', 'smooth', 'tumhare saath chup baithna bhi baat karta hai, aur woh baat meethi hai', 'silent talk'),
('hindi_english', 'smooth', 'tumhari energy se mera lazy Sunday bhi active ho jata hai', 'sunday fix'),
('hindi_english', 'smooth', 'tumse baat karte hue ghadi ko dosh deta hoon, time ka hisaab nahi raha', 'clock blamed'),
('hindi_english', 'smooth', 'main hey nahi likhta, poochhta hoon tumhara din kaisa raha', 'better opener'),
-- Hindi-English · instagram
('hindi_english', 'instagram', 'story wali chai ne mujhe invite kiya lagta hai, main aa raha hoon', 'tea invite'),
('hindi_english', 'instagram', 'yeh jagah kahan hai? mujhe bhi ghoomna hai, guide chahiye', 'guide request'),
('hindi_english', 'instagram', 'apni playlist share karo, main kaan dhoke taiyar hoon', 'playlist please'),
('hindi_english', 'instagram', 'story mein sirf tumhara shadow hai, face bhi dikhao na', 'shadow tease'),
('hindi_english', 'instagram', 'caption se zyada tumhari smile bolti hai', 'caption vs smile'),
('hindi_english', 'instagram', 'story reply karun to jawab doge? main risk le raha hoon', 'taking a risk'),
-- Maithili-English · funny
('maithili_english', 'funny', 'mero crush list me tohre first chhi, par list me ekke naam chhi', 'short list'),
('maithili_english', 'funny', 'tohre date maangab lag 4 din sochli, 3 din tohre profile dekhit gel', 'four days'),
('maithili_english', 'funny', 'mero wifi slow chhi par tohar message 1 second me aaib, yi fast lane ki chhi', 'fast lane'),
('maithili_english', 'funny', 'dost sabh kaith achhi j ham flirt neek karait chhi, par tohre saamne sirf typo', 'typo mode'),
('maithili_english', 'funny', 'tohre pehlo baar dekhli to "ki karait chhau" puchhab himmat nahi bhel, aaj bhel', 'finally brave'),
('maithili_english', 'funny', 'tohar DM me 3 baar hey likhli, 3 baar delete kaili, yi wala send', 'third draft'),
-- Maithili-English · flirty
('maithili_english', 'flirty', 'tohar story wala smile ke owner khojit chhi', 'owner search'),
('maithili_english', 'flirty', 'tohar naam sochi momo ke order bhula deli, serious side effect', 'name effect'),
('maithili_english', 'flirty', 'chat me hum bold chhi, saamne tohre aankh me dekhik nahi sait chhi', 'chat vs real'),
('maithili_english', 'flirty', 'typing dekh ke mero heart beat 120, doctor ke bataib ki nahi', 'typing effect'),
('maithili_english', 'flirty', 'ek chai, dui baat, teen ghanta, time bhoolait chhi tohre nahi', 'three hours'),
('maithili_english', 'flirty', 'tohre sang baith ke mero phone pani boring lagait achhi, jealous haye', 'phone jealous'),
-- Maithili-English · cute
('maithili_english', 'cute', 'bhinsar uthi pehle tohar story dekhait chhi, coffee baad me', 'morning order'),
('maithili_english', 'cute', 'tohar naam mero phone ke favourite me chhi, dost nahi, favourite', 'favourite'),
('maithili_english', 'cute', 'aaj mausam neek chhi, tohre sang ghum sakai to din poora ho', 'weather invite'),
('maithili_english', 'cute', 'tohar ek "hmm" mero poora din bana deb, yi power kate se aail', 'hmm power'),
('maithili_english', 'cute', 'sabse pehle tohre message karab chhi, par disturb karab sochi ruk jait chhi', 'timid morning'),
('maithili_english', 'cute', 'tohar baat sunte phone ke battery batait achhi ketna time gel', 'battery knows'),
-- Maithili-English · bold
('maithili_english', 'bold', 'seedha kait chhi: tohre sang date chahi. na kahne haq chhi, phir bhi puchhit chhi', 'asked for real'),
('maithili_english', 'bold', 'tohar number deu, hum 3 din me message karab, yi humar waada chhi', 'three days'),
('maithili_english', 'bold', 'impress karab lag dance nahi karait chhi, tohar din bana sakait chhi', 'no dance'),
('maithili_english', 'bold', 'tohar personality me phans gel chhi, aur bachab nahi chahait chhi', 'no escape'),
('maithili_english', 'bold', 'bholi 6 baje, jagah tohar marzi, hum time pe pahunchab', 'fixed plan'),
('maithili_english', 'bold', 'hum "kuch nahi" nahi kait chhi, tohre pasand aail chhi', 'no filter'),
-- Maithili-English · smooth
('maithili_english', 'smooth', 'tohar baat me depth chhi, yi Nepal me rare chhi', 'rare depth'),
('maithili_english', 'smooth', 'impress karbar koshish nahi karait chhi, tohar din neek karbar karait chhi', 'day not ego'),
('maithili_english', 'smooth', 'tohre sang chup baithab pani baat karait achhi, aur woh baat mithi chhi', 'silent talk'),
('maithili_english', 'smooth', 'tohar energy se mero lazy Sunday pani active ho jaait achhi', 'sunday fix'),
('maithili_english', 'smooth', 'tohre se baat karte ghadi ke dosh deit chhi, time ke hisaab nahi rahal', 'clock blamed'),
('maithili_english', 'smooth', 'hum hey nahi likhabit, puchhit chhi tohar din kaisan rahal', 'better opener'),
-- Maithili-English · instagram
('maithili_english', 'instagram', 'story wala chai hemme invite kelk lagait achhi, hum aa rahal chhi', 'tea invite'),
('maithili_english', 'instagram', 'yi jagah kate chhi? hemme pani ghumab chahi, guide chahi', 'guide request'),
('maithili_english', 'instagram', 'apna playlist share karu, hum kaan dhoye taiyar chhi', 'playlist please'),
('maithili_english', 'instagram', 'story me sirf tohar shadow chhi, face pani dekhau na', 'shadow tease'),
('maithili_english', 'instagram', 'caption se zyada tohar smile bolait achhi', 'caption vs smile'),
('maithili_english', 'instagram', 'story reply karab to jawab debau? hum risk le rahal chhi', 'taking a risk'),
('maithili_english', 'instagram', 'tohar momo ke plate me dui wala chhalkai, hum ekta leb aa rahal chhi', 'momo thief')
on conflict (language, category, line) do nothing;

do $$
begin
  if (select count(*) from public.pickup_lines) < 100 then
    raise exception 'expected at least 100 lines, got %', (select count(*) from public.pickup_lines);
  end if;
end $$;
