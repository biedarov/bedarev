/* LQ v3: the model of languages (22 Dec 2026). Made by design/lq/make_model.mjs from the handoff text: change it there. */
(function(){
const GEN=[0,.15,.4,.6,.85,1];
const LV={
  cefr:[['A1',.13],['A2',.26],['B1',.5],['B2',.73],['C1',1],['C2',1.45]],
  jlpt:[['N5',.11],['N4',.22],['N3',.38],['N2',.6],['N1',.95]],
  hsk:[['HSK 1',.06],['HSK 2',.1],['HSK 3',.2],['HSK 4',.38],['HSK 5',.62],['HSK 6',.88],['HSK 7–9',1.35]],
  topik:[['TOPIK 1',.13],['TOPIK 2',.26],['TOPIK 3',.5],['TOPIK 4',.73],['TOPIK 5',1],['TOPIK 6',1.4]]
};
const SYS={cefr:'CEFR',jlpt:'JLPT',hsk:'HSK',topik:'TOPIK'};
// id, name, system, FSI hours for English speakers, family path, script, morphology, word order, cases, tones, shared word pools
const LANGS=[
['ru','Русский','cefr',1100,'ie.sla.e.ru','cyr','fus','svo',1,0,{sla:.85}],
['uk','Украинский','cefr',1100,'ie.sla.e.uk','cyr','fus','svo',1,0,{sla:.85}],
['be','Белорусский','cefr',1100,'ie.sla.e.be','cyr','fus','svo',1,0,{sla:.85}],
['pl','Польский','cefr',1100,'ie.sla.w.pl','lat','fus','svo',1,0,{sla:.85}],
['cs','Чешский','cefr',1100,'ie.sla.w.cs','lat','fus','svo',1,0,{sla:.85}],
['sk','Словацкий','cefr',1100,'ie.sla.w.sk','lat','fus','svo',1,0,{sla:.85}],
['sr','Сербский','cefr',1100,'ie.sla.s.sr','cyr','fus','svo',1,0,{sla:.85}],
['hr','Хорватский','cefr',1100,'ie.sla.s.hr','lat','fus','svo',1,0,{sla:.85}],
['sl','Словенский','cefr',1100,'ie.sla.s.sl','lat','fus','svo',1,0,{sla:.85}],
['bg','Болгарский','cefr',1100,'ie.sla.s.bg','cyr','ana','svo',0,0,{sla:.8,tur:.03}],
['mk','Македонский','cefr',1100,'ie.sla.s.mk','cyr','ana','svo',0,0,{sla:.8,tur:.03}],
['lt','Литовский','cefr',1100,'ie.blt.e.lt','lat','fus','svo',1,0,{blt:.7,sla:.1}],
['lv','Латышский','cefr',1100,'ie.blt.e.lv','lat','fus','svo',1,0,{blt:.65,sla:.1,ger:.08}],
['en','Английский','cefr',0,'ie.ger.w.en','lat','ana','svo',0,0,{ger:.4,rom:.45}],
['de','Немецкий','cefr',900,'ie.ger.w.de','lat','fus','v2',1,0,{ger:.85,rom:.1}],
['nl','Нидерландский','cefr',600,'ie.ger.w.nl','lat','ana','v2',0,0,{ger:.85,rom:.1}],
['af','Африкаанс','cefr',600,'ie.ger.w.af','lat','ana','v2',0,0,{ger:.85}],
['sv','Шведский','cefr',600,'ie.ger.n.sv','lat','ana','v2',0,0,{ger:.85,rom:.08}],
['no','Норвежский','cefr',600,'ie.ger.n.no','lat','ana','v2',0,0,{ger:.85,rom:.08}],
['da','Датский','cefr',600,'ie.ger.n.da','lat','ana','v2',0,0,{ger:.85,rom:.08}],
['is','Исландский','cefr',1100,'ie.ger.n.is','lat','fus','v2',1,0,{ger:.85}],
['fr','Французский','cefr',750,'ie.rom.w.fr','lat','fus','svo',0,0,{rom:.85}],
['es','Испанский','cefr',600,'ie.rom.w.es','lat','fus','svo',0,0,{rom:.85,arb:.05}],
['ca','Каталанский','cefr',650,'ie.rom.w.ca','lat','fus','svo',0,0,{rom:.85}],
['pt','Португальский','cefr',600,'ie.rom.w.pt','lat','fus','svo',0,0,{rom:.85}],
['it','Итальянский','cefr',600,'ie.rom.w.it','lat','fus','svo',0,0,{rom:.85}],
['ro','Румынский','cefr',600,'ie.rom.e.ro','lat','fus','svo',1,0,{rom:.75,sla:.1}],
['el','Греческий','cefr',1100,'ie.grk.a.el','grk','fus','svo',1,0,{grk:.7,rom:.05}],
['sq','Албанский','cefr',1100,'ie.alb.a.sq','lat','fus','svo',1,0,{alb:.6,rom:.2,tur:.05}],
['ga','Ирландский','cefr',1100,'ie.cel.g.ga','lat','fus','vso',1,0,{cel:.8,ger:.05}],
['hy','Армянский','cefr',1100,'ie.arm.a.hy','arm','agg','sov',1,0,{arm:.6,irn:.15}],
['hi','Хинди','cefr',1100,'ie.ii.i.hi','dev','fus','sov',1,0,{ind:.7,irn:.1,arb:.05}],
['ur','Урду','cefr',1100,'ie.ii.i.ur','ara','fus','sov',1,0,{ind:.5,irn:.15,arb:.25}],
['bn','Бенгальский','cefr',1100,'ie.ii.i.bn','ben','fus','sov',1,0,{ind:.7}],
['pa','Панджаби','cefr',1100,'ie.ii.i.pa','gur','fus','sov',1,1,{ind:.7,irn:.08,arb:.05}],
['fa','Персидский','cefr',1100,'ie.ii.r.fa','ara','ana','sov',0,0,{irn:.55,arb:.35}],
['fi','Финский','cefr',1100,'ur.fn.n.fi','lat','agg','svo',1,0,{fin:.8}],
['et','Эстонский','cefr',1100,'ur.fn.s.et','lat','agg','svo',1,0,{fin:.7,ger:.1}],
['hu','Венгерский','cefr',1100,'ur.ug.h.hu','lat','agg','svo',1,0,{hun:.8}],
['tr','Турецкий','cefr',1100,'tk.og.t.tr','lat','agg','sov',1,0,{tur:.6,arb:.15,irn:.1}],
['az','Азербайджанский','cefr',1100,'tk.og.a.az','lat','agg','sov',1,0,{tur:.6,arb:.15,irn:.12}],
['kk','Казахский','cefr',1100,'tk.kp.k.kk','cyr','agg','sov',1,0,{tur:.6,sla:.1,arb:.08}],
['uz','Узбекский','cefr',1100,'tk.kr.u.uz','lat','agg','sov',1,0,{tur:.55,irn:.15,arb:.1,sla:.05}],
['ka','Грузинский','cefr',1100,'kv.kv.k.ka','geo','agg','sov',1,0,{kar:.7,irn:.05}],
['ar','Арабский','cefr',2200,'aa.sem.c.ar','ara','root','vso',1,0,{sem:.55,arb:.45}],
['he','Иврит','cefr',1100,'aa.sem.c.he','heb','root','svo',0,0,{sem:.6}],
['sw','Суахили','cefr',900,'nc.ban.e.sw','lat','agg','svo',0,0,{ban:.6,arb:.2}],
['id','Индонезийский','cefr',900,'an.mp.m.id','lat','agg','svo',0,0,{aus:.6,arb:.08,ind:.08}],
['ms','Малайский','cefr',900,'an.mp.m.ms','lat','agg','svo',0,0,{aus:.6,arb:.1,ind:.08}],
['tl','Тагальский','cefr',1100,'an.mp.p.tl','lat','agg','vso',0,0,{aus:.5,rom:.2,ger:.05}],
['ta','Тамильский','cefr',1100,'dr.s.t.ta','tam','agg','sov',1,0,{dra:.6,ind:.15}],
['vi','Вьетнамский','cefr',1100,'ax.vt.v.vi','lat','iso','svo',0,1,{vie:.5,sin:.4}],
['th','Тайский','cefr',1100,'kd.tai.s.th','tha','iso','svo',0,1,{tai:.6,ind:.15}],
['zh','Китайский','hsk',2200,'st.sin.m.zh','han','iso','svo',0,1,{sin:1}],
['yue','Кантонский','cefr',2200,'st.sin.y.yue','han','iso','svo',0,1,{sin:1}],
['ja','Японский','jlpt',2200,'jp.jp.j.ja','jpn','agg','sov',1,0,{sin:.5}],
['ko','Корейский','topik',2200,'ko.ko.k.ko','kor','agg','sov',1,0,{sin:.55}],
['eo','Эсперанто','cefr',250,'ea.ea.ea.eo','lat','agg','svo',1,0,{rom:.6,ger:.1,sla:.05}],
["wuu","Китайский У (Шанхай)","cefr",2200,"st.sin.w.wuu","han","iso","svo",0,1,{"sin":1}],
["nan","Миньнань","cefr",2200,"st.sin.n.nan","han","iso","svo",0,1,{"sin":0.9}],
["hak","Хакка","cefr",2200,"st.sin.h.hak","han","iso","svo",0,1,{"sin":1}],
["hsn","Сянский","cefr",2200,"st.sin.x.hsn","han","iso","svo",0,1,{"sin":1}],
["gan","Ганьский","cefr",2200,"st.sin.g.gan","han","iso","svo",0,1,{"sin":1}],
["bo","Тибетский","cefr",1300,"st.tib.b.bo","tib","agg","sov",1,1,{"tib":0.6}],
["my","Бирманский","cefr",1100,"st.tib.m.my","mym","agg","sov",1,1,{"tib":0.5,"ind":0.1}],
["za","Чжуанский","cefr",1100,"kd.tai.n.za","lat","iso","svo",0,1,{"tai":0.5,"sin":0.3}],
["tts","Исанский","cefr",1100,"kd.tai.s.tts","tha","iso","svo",0,1,{"tai":0.7,"ind":0.1}],
["lo","Лаосский","cefr",1100,"kd.tai.s.lo","tha","iso","svo",0,1,{"tai":0.7,"ind":0.1}],
["nod","Северотайский","cefr",1100,"kd.tai.s.nod","tha","iso","svo",0,1,{"tai":0.7,"ind":0.1}],
["km","Кхмерский","cefr",1100,"ax.kh.k.km","khm","iso","svo",0,0,{"khm":0.6,"ind":0.15}],
["mn","Монгольский","cefr",1100,"mg.mg.m.mn","cyr","agg","sov",1,0,{"mon":0.6}],
["ug","Уйгурский","cefr",1100,"tk.kr.g.ug","ara","agg","sov",1,0,{"tur":0.55,"irn":0.15,"arb":0.15}],
["mr","Маратхи","cefr",1100,"ie.ii.i.mr","dev","fus","sov",1,0,{"ind":0.7}],
["gu","Гуджарати","cefr",1100,"ie.ii.i.gu","guj","fus","sov",1,0,{"ind":0.7}],
["or","Ория","cefr",1100,"ie.ii.i.or","ori","fus","sov",1,0,{"ind":0.7}],
["as","Ассамский","cefr",1100,"ie.ii.i.as","ben","fus","sov",1,0,{"ind":0.7}],
["ne","Непальский","cefr",1100,"ie.ii.i.ne","dev","fus","sov",1,0,{"ind":0.7}],
["sd","Синдхи","cefr",1100,"ie.ii.i.sd","ara","fus","sov",1,0,{"ind":0.55,"irn":0.1,"arb":0.2}],
["skr","Сараики","cefr",1100,"ie.ii.i.skr","ara","fus","sov",1,1,{"ind":0.6,"irn":0.1,"arb":0.15}],
["bho","Бходжпури и майтхили","cefr",1100,"ie.ii.i.bho","dev","fus","sov",1,0,{"ind":0.75}],
["si","Сингальский","cefr",1100,"ie.ii.i.si","sin2","fus","sov",1,0,{"ind":0.55}],
["te","Телугу","cefr",1100,"dr.c.t.te","tel","agg","sov",1,0,{"dra":0.5,"ind":0.3}],
["kn","Каннада","cefr",1100,"dr.s.k.kn","tel","agg","sov",1,0,{"dra":0.55,"ind":0.3}],
["ml","Малаялам","cefr",1100,"dr.s.m.ml","mlm","agg","sov",1,0,{"dra":0.55,"ind":0.3}],
["sat","Сантали и другие мунда","cefr",1100,"ax.mu.s.sat","oth1","agg","sov",1,0,{"mun":0.6,"ind":0.1}],
["ps","Пушту","cefr",1100,"ie.ii.r.ps","ara","fus","sov",1,0,{"irn":0.5,"arb":0.2}],
["ku","Курдский","cefr",1100,"ie.ii.r.ku","lat","fus","sov",1,0,{"irn":0.6,"arb":0.15}],
["tg","Таджикский","cefr",1100,"ie.ii.r.tg","cyr","ana","sov",0,0,{"irn":0.6,"arb":0.25,"sla":0.05}],
["bal","Белуджский","cefr",1100,"ie.ii.r.bal","ara","fus","sov",1,0,{"irn":0.6,"arb":0.15}],
["glk","Гилянский и мазендеранский","cefr",1100,"ie.ii.r.glk","ara","ana","sov",1,0,{"irn":0.65,"arb":0.2}],
["ky","Киргизский","cefr",1100,"tk.kp.y.ky","cyr","agg","sov",1,0,{"tur":0.6,"sla":0.08}],
["tk","Туркменский","cefr",1100,"tk.og.k.tk","lat","agg","sov",1,0,{"tur":0.6,"irn":0.1}],
["tt","Татарский","cefr",1100,"tk.kp.t.tt","cyr","agg","sov",1,0,{"tur":0.55,"sla":0.12,"arb":0.08}],
["cv","Чувашский","cefr",1100,"tk.bl.c.cv","cyr","agg","sov",1,0,{"tur":0.4,"sla":0.15}],
["ce","Чеченский","cefr",1100,"nk.nk.c.ce","cyr","agg","sov",1,0,{"nak":0.6,"sla":0.1}],
["jv","Яванский","cefr",900,"an.mp.j.jv","lat","agg","svo",0,0,{"aus":0.55,"ind":0.12,"arb":0.06}],
["su","Сунданский","cefr",900,"an.mp.s.su","lat","agg","svo",0,0,{"aus":0.55,"ind":0.1,"arb":0.06}],
["mad","Мадурский","cefr",900,"an.mp.d.mad","lat","agg","svo",0,0,{"aus":0.55,"ind":0.08}],
["min","Минангкабау","cefr",900,"an.mp.m.min","lat","agg","svo",0,0,{"aus":0.6,"arb":0.08}],
["bug","Бугийский и другие языки Индонезии","cefr",900,"an.mp.u.bug","lat","agg","svo",0,0,{"aus":0.5}],
["ceb","Себуанский","cefr",1100,"an.mp.p.ceb","lat","agg","vso",0,0,{"aus":0.5,"rom":0.2,"ger":0.04}],
["ilo","Илоканский","cefr",1100,"an.mp.p.ilo","lat","agg","vso",0,0,{"aus":0.5,"rom":0.15,"ger":0.04}],
["hil","Хилигайнон","cefr",1100,"an.mp.p.hil","lat","agg","vso",0,0,{"aus":0.5,"rom":0.2,"ger":0.04}],
["mg","Малагасийский","cefr",1000,"an.mp.b.mg","lat","agg","vso",0,0,{"aus":0.4,"rom":0.06}],
["tpi","Ток-писин","cefr",500,"cr.en.p.tpi","lat","ana","svo",0,0,{"ger":0.5,"rom":0.05}],
["ppl","Языки Папуа","cefr",1200,"pp.pp.p.ppl","lat","agg","sov",1,0,{"pap":0.4}],
["ppm","Языки Папуа, второй","cefr",1200,"pq.pq.p.ppm","lat","agg","sov",1,0,{"pap":0.2}],
["ha","Хауса","cefr",1100,"aa.cha.w.ha","lat","fus","svo",0,1,{"cha":0.6,"arb":0.2}],
["yo","Йоруба","cefr",1100,"nc.vn.y.yo","lat","iso","svo",0,1,{"vni":0.5,"ger":0.05}],
["ig","Игбо","cefr",1100,"nc.vn.i.ig","lat","agg","svo",0,1,{"vni":0.45,"ger":0.05}],
["ff","Фула","cefr",1100,"nc.atl.f.ff","lat","agg","svo",0,0,{"atl":0.5,"arb":0.15}],
["ngx","Малые языки Нигерии","cefr",1100,"nc.bc.x.ngx","lat","agg","svo",0,1,{"bnc":0.45,"vni":0.15}],
["pcm","Пиджин (Западная Африка)","cefr",500,"cr.en.w.pcm","lat","ana","svo",0,1,{"ger":0.6,"rom":0.2}],
["ak","Акан","cefr",1100,"nc.kw.a.ak","lat","agg","svo",0,1,{"kwa":0.55}],
["ee","Эве и другие языки Ганы","cefr",1100,"nc.kw.g.ee","lat","iso","svo",0,1,{"kwa":0.4}],
["wo","Волоф","cefr",1100,"nc.atl.w.wo","lat","agg","svo",0,0,{"atl":0.5,"arb":0.15,"rom":0.08}],
["bm","Бамбара и дьюла","cefr",1100,"nc.md.b.bm","lat","ana","sov",0,1,{"mnd":0.6,"arb":0.1}],
["mos","Мооре и другие гур","cefr",1100,"nc.gur.m.mos","lat","agg","svo",0,1,{"gur":0.55}],
["bci","Бауле и другие языки Кот-д’Ивуара","cefr",1100,"nc.kw.b.bci","lat","iso","svo",0,1,{"kwa":0.5}],
["fon","Фон и другие языки Бенина и Того","cefr",1100,"nc.kw.f.fon","lat","iso","svo",0,1,{"kwa":0.45}],
["ln","Лингала","cefr",900,"nc.ban.c.ln","lat","agg","svo",0,1,{"ban":0.55,"rom":0.08}],
["lua","Луба","cefr",1100,"nc.ban.l.lua","lat","agg","svo",0,1,{"ban":0.6}],
["kg","Киконго","cefr",1000,"nc.ban.h.kg","lat","agg","svo",0,1,{"ban":0.55}],
["cdx","Малые языки Конго","cefr",1100,"nc.ban.d.cdx","lat","agg","svo",0,1,{"ban":0.5}],
["ki","Кикуйю и другие языки Кении","cefr",1100,"nc.ban.k.ki","lat","agg","svo",0,1,{"ban":0.55}],
["luo","Луо и другие нилотские","cefr",1100,"ns.nil.l.luo","lat","agg","svo",0,1,{"nil":0.5}],
["suk","Сукума и другие языки Танзании","cefr",1100,"nc.ban.f.suk","lat","agg","svo",0,1,{"ban":0.55}],
["lg","Луганда","cefr",1100,"nc.ban.g.lg","lat","agg","svo",0,1,{"ban":0.55}],
["nyn","Ньянколе и другие языки Уганды","cefr",1100,"nc.ban.g.nyn","lat","agg","svo",0,1,{"ban":0.55}],
["rw","Киньяруанда и кирунди","cefr",1100,"nc.ban.g.rw","lat","agg","svo",0,1,{"ban":0.55}],
["ny","Чичева","cefr",1100,"nc.ban.n.ny","lat","agg","svo",0,1,{"ban":0.6}],
["bem","Бемба и другие языки Замбии","cefr",1100,"nc.ban.m.bem","lat","agg","svo",0,1,{"ban":0.58}],
["sn","Шона","cefr",1100,"nc.ban.s.sn","lat","agg","svo",0,1,{"ban":0.58}],
["vmw","Макуа и другие языки Мозамбика","cefr",1100,"nc.ban.p.vmw","lat","agg","svo",0,1,{"ban":0.5}],
["umb","Умбунду и кимбунду","cefr",1100,"nc.ban.r.umb","lat","agg","svo",0,1,{"ban":0.5}],
["zu","Зулу","cefr",1100,"nc.ban.z.zu","lat","agg","svo",0,1,{"ban":0.58}],
["xh","Коса","cefr",1100,"nc.ban.z.xh","lat","agg","svo",0,1,{"ban":0.58}],
["st","Сото","cefr",1100,"nc.ban.t.st","lat","agg","svo",0,1,{"ban":0.55}],
["tn","Тсвана и северный сото","cefr",1100,"nc.ban.t.tn","lat","agg","svo",0,1,{"ban":0.55}],
["am","Амхарский","cefr",1100,"aa.sem.e.am","eth","root","sov",0,0,{"sem":0.4,"eth":0.3}],
["ti","Тигринья","cefr",1100,"aa.sem.e.ti","eth","root","sov",0,0,{"sem":0.4,"eth":0.3}],
["om","Оромо","cefr",1100,"aa.cus.o.om","lat","agg","sov",1,0,{"cus":0.5}],
["so","Сомали","cefr",1100,"aa.cus.s.so","lat","agg","sov",1,1,{"cus":0.45,"arb":0.15}],
["sid","Сидамо и другие языки юга Эфиопии","cefr",1100,"aa.cus.d.sid","lat","agg","sov",1,0,{"cus":0.45}],
["ber","Берберский","cefr",1100,"aa.ber.b.ber","lat","root","vso",0,0,{"ber":0.5,"arb":0.25}],
["qu","Кечуа и аймара","cefr",1100,"qu.qu.q.qu","lat","agg","sov",1,0,{"que":0.6,"rom":0.15}],
["gn","Гуарани","cefr",1100,"tp.tp.g.gn","lat","agg","svo",0,0,{"tup":0.6,"rom":0.12}],
["myn","Языки майя и науатль","cefr",1100,"my.my.m.myn","lat","agg","vso",0,0,{"may":0.5,"rom":0.12}],
["ht","Гаитянский креольский","cefr",600,"cr.fr.h.ht","lat","ana","svo",0,0,{"rom":0.75}],
["gl","Галисийский","cefr",620,"ie.rom.w.gl","lat","fus","svo",0,0,{"rom":0.85}],
["eu","Баскский","cefr",1100,"bq.bq.b.eu","lat","agg","sov",1,0,{"bas":0.7,"rom":0.12}],
["cy","Валлийский","cefr",1000,"ie.cel.b.cy","lat","fus","vso",0,0,{"cel":0.7,"ger":0.08}],
["lb","Люксембургский","cefr",900,"ie.ger.w.lb","lat","fus","v2",1,0,{"ger":0.8,"rom":0.12}],
["yi","Идиш","cefr",900,"ie.ger.w.yi","heb","fus","v2",1,0,{"ger":0.75,"sla":0.08,"sem":0.08}],
["la","Латынь","cefr",900,"ie.rom.o.la","lat","fus","sov",1,0,{"rom":0.7}],
['xx','Другой язык 1','cefr',1100,'xx','xx','xx','xx',2,2,{}],
['xx2','Другой язык 2','cefr',1100,'xx2','xx2','xx2','xx2',3,3,{}]
].map(a=>({id:a[0],n:a[1],sys:a[2],fsi:a[3],p:a[4].split('.'),sc:a[5],m:a[6],o:a[7],c:a[8],t:a[9],x:a[10]}));
const BY=Object.fromEntries(LANGS.map(l=>[l.id,l]));
const OVR={'ru|uk':.8,'be|ru':.85,'be|uk':.88,'pl|uk':.6,'be|pl':.6,'cs|sk':.9,'hr|sr':.95,'hr|sl':.75,'sl|sr':.72,'no|sv':.9,'da|no':.9,'da|sv':.82,'is|no':.55,'da|is':.5,'is|sv':.5,'es|pt':.88,'es|it':.75,'it|pt':.7,'es|fr':.6,'fr|it':.65,'fr|pt':.58,'ca|es':.85,'ca|fr':.68,'ca|it':.72,'ca|pt':.72,'de|nl':.7,'en|nl':.52,'de|en':.45,'af|nl':.85,'af|de':.55,'af|en':.48,'hi|ur':.8,'bn|hi':.5,'hi|pa':.6,'pa|ur':.6,'yue|zh':.75,'ja|ko':.4,'et|fi':.7,'ar|he':.45,'bg|ru':.68,'bg|sr':.7,'bg|mk':.92,'mk|sr':.75,'cs|pl':.65,'pl|sk':.65,'az|tr':.8,'id|ms':.9,'lt|lv':.6,'lt|pl':.3,'lt|ru':.28,'lv|ru':.27,'wuu|zh':.78,'hsn|zh':.85,'gan|zh':.82,'hak|zh':.76,'nan|zh':.72,'nan|yue':.62,'hak|yue':.74,'jv|su':.5,'id|jv':.42,'id|su':.45,'jv|mad':.5,'id|mad':.4,'id|min':.8,'bug|id':.36,'min|ms':.8,'hi|mr':.6,'gu|hi':.6,'bn|or':.65,'as|bn':.8,'hi|ne':.6,'hi|sd':.5,'pa|skr':.8,'sd|skr':.65,'skr|ur':.6,'bho|hi':.75,'bho|ne':.6,'sd|ur':.52,'kn|te':.5,'ml|ta':.65,'ta|te':.4,'kn|ta':.45,'kn|ml':.42,'fa|ps':.38,'fa|ku':.5,'fa|tg':.9,'fa|glk':.7,'bal|fa':.5,'kk|ky':.85,'kk|tt':.65,'ug|uz':.75,'az|tk':.7,'th|tts':.75,'lo|tts':.92,'nod|th':.72,'lo|th':.7,'th|za':.4,'ceb|tl':.6,'ilo|tl':.5,'hil|tl':.65,'ceb|hil':.75,'en|pcm':.6,'en|tpi':.42,'xh|zu':.85,'st|tn':.82,'st|zu':.55,'tn|zu':.55,'lg|nyn':.65,'nyn|rw':.6,'am|ti':.5,'ar|ber':.27,'fr|ht':.55,'gl|pt':.9,'es|gl':.86,'de|lb':.75,'de|yi':.65,'it|la':.5,'es|la':.45,'fr|la':.4,'la|pt':.45};
const ALPHA=['lat','cyr','grk'],BRAHMI=['dev','ben','gur'];
const scr=(a,b)=>a===b?1:ALPHA.includes(a)&&ALPHA.includes(b)?.35:BRAHMI.includes(a)&&BRAHMI.includes(b)?.35:a+b==='hanjpn'||a+b==='jpnhan'?.6:a+b==='araheb'||a+b==='hebara'?.2:0;
const msim=(a,b)=>a===b?1:a+b==='anaiso'||a+b==='isoana'?.5:a+b==='fusroot'||a+b==='rootfus'?.4:0;
const osim=(a,b)=>a===b?1:(a==='v2'&&(b==='svo'||b==='sov'))||(b==='v2'&&(a==='svo'||a==='sov'))?.5:0;
const OTHER=new Set(['xx','xx2']);
// deterministic standard normal from a key: the same draw always gets the same noise
function hn(str,seed){
  let h1=0x9e3779b9^seed,h2=0x85ebca6b^Math.imul(seed,31);
  for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1^=h1>>>15;h1=Math.imul(h1,2246822507);h1^=h1>>>13;h2^=h2>>>16;h2=Math.imul(h2,3266489909);h2^=h2>>>15;
  const u1=((h1>>>0)+1)/4294967297,u2=((h2>>>0)+1)/4294967297;
  return Math.sqrt(-2*Math.log(u1))*Math.cos(2*Math.PI*u2);
}
const CENTRAL={K:.75,w:[.5,.25,.15,.1],nat:1.8,hx:1,w2:.5,seed:0,sp:0,sb:0,sl:0};
function makeModel(P){
  const nz=(k,s)=>P.seed&&s?Math.exp(s*hn(k,P.seed)):1;
  const sc=new Map();
  function sim(a,b){
    if(a.id===b.id)return 1;
    if(OTHER.has(a.id)||OTHER.has(b.id))return 0;
    const k=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;
    if(sc.has(k))return sc.get(k);
    let s;
    if(k in OVR)s=OVR[k];
    else{
      let d=0;while(d<a.p.length&&d<b.p.length&&a.p[d]===b.p[d])d++;
      let lx=0;for(const q in a.x)if(b.x[q])lx+=Math.min(a.x[q],b.x[q]);
      const ty=.4*msim(a.m,b.m)+.3*osim(a.o,b.o)+.2*(a.c===b.c)+.1*(a.t===b.t);
      const w=P.w;s=w[0]*GEN[Math.min(d,5)]+w[1]*lx+w[2]*ty+w[3]*scr(a.sc,b.sc);
    }
    s=Math.min(.97,s*nz('p'+k,P.sp));
    sc.set(k,s);return s;
  }
  const bc={};
  const base=L=>bc[L.id]??(bc[L.id]=(L.id==='en'?1050:L.fsi/(1-P.K*sim(BY.en,L)))*nz('b'+L.id,P.sb));
  const lvt={};
  for(const s in LV){let m=0;lvt[s]=Object.fromEntries(LV[s].map(([k,f])=>{m=Math.max(m*1.02,f*nz('l'+s+k,P.sl));return[k,m]}))}
  const frac=(sys,lv)=>lv==='nat'?P.nat:lvt[sys][lv]??lvt[sys][LV[sys][0][0]];
  // a helper only covers the part of the target up to its own level
  const help=(fi,fj)=>Math.pow(Math.min(1,fi/fj),P.hx);
  function core(rows){
    const it=rows.map(r=>{const L=BY[r.id];return{L,lv:r.lv,nat:r.lv==='nat'&&!r.o,f:Math.max(1e-4,(r.f??frac(L.sys,r.lv))*(r.o||1))}});
    const n=it.length;
    if(!n)return{it,lu:0,steps:[],noNative:true};
    const N=1<<n,full=N-1;
    const raw=it.map(a=>base(a.L)*a.f);
    // t[j][i]: share of language j's cost that language i alone saves
    const t=it.map((a,j)=>it.map((b,i)=>i===j?0:P.K*sim(a.L,b.L)*help(b.f,a.f)));
    const dp=new Float64Array(N).fill(Infinity),from=new Int32Array(N).fill(-1),add=new Int32Array(N).fill(-1);
    const nats=it.map((a,i)=>a.nat?i:-1).filter(i=>i>=0);
    if(nats.length)nats.forEach(i=>{dp[1<<i]=0;add[1<<i]=i});else dp[0]=0;
    for(let m=0;m<N;m++){
      if(dp[m]===Infinity)continue;
      for(let j=0;j<n;j++){
        if(m>>j&1)continue;
        let tm=0,pr=1;
        for(let i=0;i<n;i++)if(m>>i&1){const v=t[j][i];pr*=1-P.w2*v;if(v>tm)tm=v}
        const T=m?Math.min(P.K,1-(1-tm)*pr/(1-P.w2*tm)):0;
        const nm=m|1<<j,c=dp[m]+raw[j]*(1-T);
        if(c<dp[nm]-1e-9){dp[nm]=c;from[nm]=m;add[nm]=j}
      }
    }
    // never below any subset of your own languages: learning more can't lower the score
    let best=full;for(let k=1;k<N;k++)if(dp[k]<Infinity&&dp[k]>dp[best]+1e-9)best=k;
    const steps=[];let m=full;
    while(m>0){
      const j=add[m];
      if(from[m]<0&&it[j].nat&&m===1<<j){steps.push({j,h:-1,cost:0,save:0,root:true});break}
      const pm=from[m],cost=dp[m]-(pm>0?dp[pm]:0);
      let h=-1,tm=0,cnt=0;
      for(let i=0;i<n;i++)if(pm>>i&1&&pm>=0){const v=t[j][i];if(v>.005)cnt++;if(v>tm){tm=v;h=i}}
      const save=1-cost/raw[j];
      steps.push({j,h,cost,save,extra:save>tm+.015?cnt-1:0});
      if(pm<=0)break;
      m=pm;
    }
    steps.reverse();
    return{it,lu:dp[best],lu0:dp[full],steps,noNative:!nats.length};
  }
  // strict: a level one step lower must never score higher (guards rare transfer side effects)
  function compute(rows,strict){
    const r=core(rows);
    if(!strict)return r;
    rows.forEach((x,i)=>{
      if(x.lv==='nat'||x.f!=null)return;
      const L=LV[BY[x.id].sys],k=L.findIndex(z=>z[0]===x.lv);
      if(k<1)return;
      const v=core(rows.map((y,j)=>j===i?{id:y.id,lv:L[k-1][0]}:y)).lu;
      if(v>r.lu)r.lu=v;
    });
    return r;
  }
  return{P,sim,base,frac,compute};
}
const erfc=x=>{const z=Math.abs(x),t=1/(1+.5*z),r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));return x>=0?r:2-r};
function ninv(p){
  const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],
  b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],
  c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],
  d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416],pl=.02425;
  let q,r;
  if(p<pl){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  q=p-.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}
// population table: p0 = share with zero load; q = [prob, ln load] for the positive part; a = Pareto slope past the last point
function upperTail(T,lu){
  if(lu<=0)return 1-T.p0/2;
  const x=Math.log(lu),q=T.q,last=q[q.length-1];
  let s;
  if(x<=q[0][1])s=1;
  else if(x>=last[1])s=(1-last[0])*Math.exp(-T.a*(x-last[1]));
  else{
    let i=1;while(q[i][1]<x)i++;
    const [p1,x1]=q[i-1],[p2,x2]=q[i],k=x2>x1?(x-x1)/(x2-x1):1;
    s=p1>=.98?Math.exp(Math.log(1-p1)+k*(Math.log(1-p2)-Math.log(1-p1))):1-(p1+k*(p2-p1));
  }
  return(1-T.p0)*s;
}
function score(T,lu){
  const u=Math.min(1-1e-12,Math.max(1e-15,upperTail(T,lu)));
  return{lq:Math.max(40,Math.min(200,100-15*ninv(u))),u};
}
const LQM={LANGS,BY,LV,SYS,CENTRAL,makeModel,score,upperTail,ninv,hn};
if(typeof module!=='undefined')module.exports=LQM;else window.LQM=LQM;
})();
