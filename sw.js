// Service worker for the IELTS Tower of Cohesion app: keeps the game and Emma's recordings on the device so it works offline.
// build/release.mjs fills in the build id and both lists: every file with the start of its SHA-256 sum. A file that does not
// match its sum is refused, so a copy never mixes two versions, and a replaced recording is fetched again by itself.
const BUILD = '199e88be26';
const SHELL_CACHE = 'ielts-tower-shell-' + BUILD;
const VOICE_CACHE = 'ielts-tower-voice-v1';
const SHELL = {"index.html":"889cc8598bf6","manifest.webmanifest":"8448a375610a","icons/apple-touch-icon.png":"b8ab47a5fee7","icons/favicon-32.png":"cc4f36e70b5b","icons/favicon-64.png":"93f6e065dad5","icons/icon-192.png":"2e799e73e6a4","icons/icon-512.png":"ab42ae0b3e94","icons/icon-maskable-192.png":"c253e3e000b7","icons/icon-maskable-512.png":"60ae621fde98","icons/icon.svg":"74ee58840651","art/camp-bg.jpg":"f68a65f902b3","art/npc-beatrice.jpg":"e815d80f5794","art/npc-bram.jpg":"35a972062311","art/reunion-citadel.jpg":"2255b58bfdac","run/cover.jpg":"669a3b3a177a","run/models3d.js":"3b6ba648977a","run/music.js":"62ba9634cbfa","run/rules.js":"9c61e50626c2","run/run.css":"4fee8b0f161c","run/run.js":"52cc0e4b3f4e","run/three.js":"9a20836909d8","run/visuals3d.js":"989da2572c68","run/world.js":"a4be3e212e62","camp/camp.css":"65883f116e2d","camp/camp.js":"6b33a01fe796","camp/citadel3d.js":"271690054a26","camp/content-extra.js":"0ec24946ff13","camp/duel-rules.js":"a7ac31a71e04","camp/duel.js":"e06fcf6f441c","camp/dungeon-3d.js":"fb7e4d537756","camp/dungeon-rules.js":"c8cc733404af","camp/dungeon.js":"499961cdb787","camp/npc.js":"d615b4816fbd","camp/ps-menu.js":"f04f3fdcd670","camp/rules.js":"1c8a414b1fea","camp/slots.js":"4d7875fe85fc"};
const VOICE = {"1022cysn1wv":"126a5cf5","105ixku2p4o":"8e0d63de","105mn9hvlf3":"3f2b3714","10buyo8qnjj":"18695433","10cfy3kvadi":"d29767f8","10dpai902yq":"7dc230e2","10h8gy9s9s7":"06fd7e15","10ih2min46q":"3623dff6","10jd0zyo23l":"363738b4","10lmxb3x2qw":"5adcf3db","10nlnvg4txu":"e054b83f","10od3pa0mzp":"f682ab51","10oxpib5qv9":"d6607e75","10qde3iwqhk":"293fa426","10v3nwzkoag":"e456ea99","10vg9e76ag3":"ca45513a","1147t4dwgyl":"f2ab13df","11490b200sw":"61490c55","1150vlyb1jf":"c9b8ac7b","116jcie4jeg":"736fe08d","1173mdarukd":"5b4a12c4","1178chh2qmw":"3f6d7135","11cyvih8dk4":"4a87ebb3","11ef8z5qxnm":"42e63474","11g684irt08":"f3f010d3","11hbnn8xzwr":"b075042c","11htobidg4n":"0bc22af6","11mxgfscrgi":"4f741d8f","11ncd2rmzhz":"43681f07","11nejrjekrp":"083c3bae","11usfjarwtz":"8f170e23","120x7925s1a":"c23450c1","12asbus1d1j":"b113d640","12bhep08vvh":"0339ee87","12imghqaxez":"7a42f305","12lisjjey0r":"ed4ec5c4","12rky3ygn5g":"6d299e25","12vo7wdd996":"4f7a123c","12wu3mdu558":"19daca7a","12yut7hj3dz":"db351bcb","130zea2evwx":"47964dbc","1319qs7fca9":"99134e94","13ap7gq2c8t":"ebbf844a","13b2dibbeld":"1f6d9954","13bar39r108":"01f623a1","13cyymbir2n":"eb43808b","13cz4x5drm":"b6a093e9","13d94w8dryl":"7a1c755f","13lil2louj8":"d30be7be","13m8f01gu63":"afd262e7","13pwpt8dfye":"a63c1a84","13rod4h6ozz":"af5a1cfb","13udy5u6o4r":"9bff4de7","13uvy08jf0g":"9fe6c509","13v5p6p3g8y":"7487a98f","13xhusv0jx3":"b8ac2dc9","13xxzuy7g3f":"156bc6c9","13yoilgek63":"8fe60f96","13z0oszqi3y":"a0320299","1411bv34asl":"90b48207","143ty9stwax":"ed2c851e","144f3xj4xda":"6d949f74","14clhv32zkf":"2a39d165","14g00y7kaj1":"81149f7b","14i8k6o1ufe":"a7d4a61c","14jmnug7ipy":"83fc8bf5","14lck0zxge6":"81534711","14le0joix64":"aa84e807","14rfzl8p9rf":"64bfc314","14tr9637qo8":"33a92c33","14uop6ga17u":"8a0c325a","14v6t0xt07s":"9540a760","1502nr35zqt":"02287e2f","153ebcdrb14":"a3d70fb8","156pf674lh6":"987334b1","15g8alvuk6d":"644668af","15h1uvlfu9j":"744a4537","15hvybizrwo":"ab794099","15jqj6vuxuq":"72f0913e","15oq6yggwfs":"abce91c5","15sna481fkp":"f8be9454","15wqf9vtcc8":"fe6a1962","15xw9ttf1bv":"3eec9ed5","16a1exuni8l":"0d75a02d","16c41p7fk7r":"40a0621c","16dmhhq22ab":"dac96e64","16hb8x4xjh2":"b9b9460e","16hi8j7ncb7":"5d154492","16i49vnxfw9":"651ed9cf","16l923fbg5a":"849369d9","16p3uvhkhe5":"6446cc9e","16qww3ne54q":"193ed50f","16w9nvopzz0":"56fac2b1","16xuk9oawey":"a7005913","1717pegjz0n":"b9204453","172pqhij4bp":"a817ad2f","173j07j2l53":"74da3dbe","177pqsgqlin":"3272f36c","17c7ifykbzz":"bedec05f","17ecprio742":"3f9871b1","17gxhjroxhq":"6b292294","17ik9m5qrf3":"8275cec3","17jkxcae7v":"6ba72516","17ram7r69ri":"1f815522","17wiiriukmk":"4c6a4350","17x3xxs20dx":"0c86c395","17xwyyiio5i":"54949dc5","180ri0khi5o":"54a4f605","18azn5n5m8k":"e28e6b6e","18i0nuu0okj":"29d3eed0","18j92p9225c":"a80d90bf","18mtw2e4kcu":"2a1aee06","18n8v9j8wap":"93b8f2f0","18oft9dbsc6":"2a64f8e0","18qc2wxpu0s":"b21c0933","18rwe83b61s":"aea49a9d","18yi7a1i6dt":"540537f9","1915uetl2pt":"d3e91c03","191ofsq78ko":"b9a2b589","193l2xofx1p":"662a2d12","195noq3vkwn":"9c7e9d48","1967uaxkcfl":"5cec0b63","19cztvqkbpi":"b632c04c","19diiq0529p":"43980abf","19doxluvjnh":"c351fe99","19ey8thn0h7":"51f7c82f","19lyu3lc3ug":"6d9fba27","19mpreyw5qk":"817cf997","19psn475ado":"a5a79c49","19q4g4fir65":"6e7b3799","19sf5cfydno":"6ec641e2","19w7oxx7h6v":"55a30547","19yu4b2qiad":"9971b9bd","1a1443pr8cz":"fac534dd","1a3si943tir":"97e2d729","1a5i7box0r9":"69c9d724","1a9fc6gbo3n":"a91003ac","1abq5mb94s6":"d49a07c3","1afgiwo99mz":"ba9a094a","1ainr67j0xj":"7aed3b2d","1aj3qknxt32":"f7f8d849","1ajkzlxqxuz":"b230aec1","1ap1298lmq1":"8f9b4072","1apd6z2igtd":"03ad8d23","1apqmmhpy7o":"59531844","1aqlozvwt5o":"2c58d668","1azgj4ui5kh":"08a6099f","1b2hkyks9b2":"3cc4b5ec","1b2vr996i3u":"ac342e96","1bbxw8c0r7x":"63382478","1bdyosezm9x":"2ec1effa","1bfijxbfibw":"674e857e","1bgt1sgbtd5":"0cb7e5c4","1bhcdw6ff91":"3063dd7a","1bi1cc3wnzy":"e6c55efa","1bkoqqrfavf":"2b69ab09","1bngmb836fk":"ea608890","1bofqoaiwkv":"f2667cf0","1brm3xq4ytx":"c5552e93","1brwt6wkspg":"1738f66d","1bv4becdjvd":"93703653","1bvfktqi8qw":"84028b26","1bw096artxr":"3b7b9a31","1bz3sv55ap0":"ff38e7cc","1bzve5iqheg":"c91963da","1c0jbm7ns2s":"dba22a3c","1c1eo06o4zp":"b35ddaf1","1c5dqeqkp75":"527af562","1c5mg8opw8o":"301cac1a","1c62lcs66qq":"490dfef2","1c6d2ko5vjm":"569ef291","1c6lrpdnefl":"ecc1699b","1can1d78t2l":"bb83f8d5","1cbek0gbcps":"93e06dbf","1cjsaw08kad":"1c525296","1cl7ty6nph5":"65cd77cc","1ctripk1ufs":"b7adeeeb","1cvmg7l93tn":"7751f987","1cxs56uv5gf":"9456d185","1d5aszydgpv":"52de7428","1d9r3q1qxcz":"9707d5a4","1danx3w8fsj":"4839d5d1","1dch4a1qmnn":"75ba6d4d","1dffom19wv0":"b2befd5e","1dh2hpeavs":"e1ea01e6","1di1vlv61cq":"7d45dbf5","1djitv1dkj7":"07886b4e","1djy2muzagr":"1af7c9c3","1dnuovhem8m":"0af914b0","1dovbu5czco":"68e85020","1dp0i25r7ys":"7771f463","1dqenkik14s":"efd495e6","1dvu6htxg5x":"60386cb6","1dxdp6kntiq":"dbf32f67","1e6ar3lz258":"40df0920","1e8h8q8llh1":"431a76ba","1eckamv4vwr":"49e8a248","1efs10wg47o":"2d9af501","1efu6w01pit":"c911b1d1","1eghi2ihypp":"061e2947","1ekgyqc8wtz":"31b29d18","1evcljbtsk2":"f09da394","1ez4uh0bw0j":"28596897","1f3w80b5kpj":"e139fd14","1f4t9zvm9nj":"c533f2f3","1f6tvkcpaj8":"fafdf30a","1f8dndg7b4t":"61989705","1f8w0uh7370":"7091a3a0","1fcqi105wuu":"6099d6d2","1fdfyt6ey5w":"8abb4d03","1fdljqsg52l":"155df104","1fkggr35a3f":"f6682c09","1fmco56m8vk":"5d09429b","1fpvp0sd5sb":"5e3d5060","1fqxcgy69ow":"d6cd8538","1fwaz0xndeb":"958e2025","1fx3ycabsdq":"97d9498d","1g4htie92o9":"37cac109","1gavhzgk12l":"ef190c01","1gf2a7a13sg":"3b6021d1","1ggjhyrvy4r":"75d668c1","1ghcr6opiah":"2a24f64c","1gpzm3535m2":"f9f1406d","1grbp6bgvd":"32511d00","1h2kvlozung":"dee7be5b","1h79nlair23":"f0cf61b1","1ha0y5ha2lh":"8a99e772","1habemrzcjc":"d1632e40","1hbvd235l4i":"71b46c90","1hk2nk83e1b":"16854537","1hl4mvf7cwc":"92cddafa","1hmb31jllmq":"44125763","1hpp9egtd3w":"fdcb6f4f","1hrh0684h9g":"b4d350fa","1hsfmdzqt0g":"2725768b","1ht37eps2uc":"28ef3f69","1husxiko67o":"cc63ca79","1huu6i3nbfh":"32d6a444","1hzgin0f49i":"f02b2eeb","1i16t59kwjl":"118f199e","1i8y90dlzwu":"da94c25a","1i940aqlawd":"bf9961f0","1ibhh1y76tc":"20c396b8","1ibownszwm6":"dc300117","1ihfyxwmtn6":"5c2cb366","1ihncge9l27":"f21d8d32","1im5z3y6l0g":"5d243a6a","1iqpm66xalc":"e635f923","1iue9pbeob1":"a6fbdf9d","1iyxvtojx0z":"6db300cc","1j3mwsllyel":"cee05015","1j4x7knmpbm":"f7ed762d","1j508okhdwe":"8ca1ac92","1j6u7v9hmjg":"278752d5","1j7lj0o5nxv":"2bfccf3a","1jbfx8k7t3d":"5378e823","1jbvu1497ag":"7211d04a","1jcr6ykapea":"af0f19e9","1je2c327e1w":"547f5904","1jeir85b9mm":"79f2efed","1jeowp2q7fe":"c07d9fa9","1jkfmtt0eym":"627d1677","1jl7llxsju6":"51fda6e9","1jlm9ux7rxi":"3ad64ef0","1jmnb337x42":"23648b66","1jmq0t3p3jm":"079b517f","1jns8v1acqj":"a6f723c1","1jtsr6nwrjx":"856c32a6","1jttgjagei9":"1b3dd997","1jzu1xw7ufo":"4412d022","1k45s5wf21n":"27054838","1k7vde1pkrx":"6079f30f","1k80wf4mx28":"2849d297","1kbwpoynkgl":"846d0ab1","1kfff2ma2e2":"c4d616a9","1kg7wwrgxyh":"8f3335ef","1kg8y52432y":"6ac8b150","1khvd2kw37q":"8480b175","1kkvjy9g74":"3dbd760c","1klt5ft59q8":"f8c6a279","1klypaj43i2":"0c70c5f5","1kncialnhoi":"165edb33","1knjb6ll1it":"2dbe30e1","1kox5eazbwl":"91bb009d","1kp72d7fgox":"c80c3fe6","1krcmkrbgz":"763b6091","1krgy62fhnd":"06d044f0","1kwr5szxryd":"95eefaf9","1kyqdzgt5fp":"3899659a","1l1crugzqkw":"0bf6da14","1l4th1su1sp":"b8eb069d","1l53cf0giwv":"f0bb95e3","1l5l9ny6ykl":"5ff3ae64","1l6mdxv6uu7":"990d89af","1l8nou1e5ts":"4bdc18d9","1la51b5jssf":"19256db1","1la8zhjsj7k":"5bfd9c2d","1lcql17appj":"a5339892","1lh4vbtn3o0":"83a297b8","1lixpjwkpha":"762c4b55","1ll3t665yeu":"41f61de7","1ll98f766v0":"11bd603c","1lod4jet0i0":"3bdb9479","1lpolvc7543":"3041d4a7","1ltplp6jjgk":"de8baaec","1lvk2u7snoz":"4e9c27bb","1lzop1p3pd4":"6c8f0ecc","1m1ru1vq6nt":"a073b46e","1m2dl2quobe":"9f8dd869","1m3ba0z5ord":"c5c72521","1m3flzgotx1":"dcb57b76","1m8kazikorx":"9f8447ac","1maahfgu4kv":"5a407ce2","1mbc4pzh8bg":"3ca5a7f5","1mboi25psv2":"26044f81","1mctqa255vc":"e99e34d3","1mcz7fj3c6g":"b8bc96a6","1mfipbcv18y":"2ff59acf","1mlc5llwzaw":"87316375","1mp3zp6l8w2":"70c9f984","1mqv94qeo0p":"956dd247","1mtd68qgz6":"36b3cc73","1muutn9if6f":"24e302ec","1n14dw77ev6":"4ec251ee","1n4dvldolp4":"260ca556","1n6q9w04zq":"5fde3552","1ng2f8dcc7n":"32c98009","1ngy2dbn1oc":"52be68ff","1ni0w0o3dkw":"fd6956e3","1nmsfnkdcj":"6b72da89","1npfgsyx7h0":"0493fcd6","1nprnmsevgp":"48264442","1nrgxg9ofa3":"6656891c","1nrm1x174ha":"52ef3bc3","1nseurb73vj":"61f70b5c","1nw0r3nvy1n":"60304aa8","1nw6ejj96c7":"c268387b","1nwvtzvu0v8":"34d1de08","1nxndbppdr3":"4db1a3dd","1nyvyovs0ls":"79fd709a","1nz4eta0ut6":"af7fad4e","1nzn0myu5oz":"0683ff30","1o0hqfx6ahw":"708e67cf","1odrf3yt9rd":"08fbac6b","1oerk04zzwm":"f78328c7","1of9hrfbvoy":"96325e33","1oh3hn8ray5":"e6f0e67d","1oj647srop2":"aceedc14","1ojlfsaza28":"4d1c47ba","1os50pdhq1m":"02682eec","1os7n23kirr":"f7f66bae","1owe8r6r32q":"0dc9ee0b","1oy0wrloaiq":"a29b81e6","1p0i3kukue1":"0506221b","1p13jmsdb51":"ba5d2a18","1p2somaf2g6":"bca87e0c","1p3asbt3p90":"83b475e5","1p40b7iibg":"f25b51d6","1p5kzwhvg8o":"f2e8e337","1p9cf5f0gtj":"2c495f8b","1p9h7zjos2a":"11fe9e97","1pba2hru7vy":"7e330b1a","1pbcrno41yg":"ed3900c5","1pi8vqz6cok":"6e3d7804","1pk4fmjd3u6":"6bf2627e","1plkvoatqxq":"e7374603","1pn7bl5yu5v":"df1f090e","1pr6mdmc485":"7b00612f","1pyi0ps2s6i":"be76d93b","1q0fg9kcbhp":"1ad883a8","1q3mj3e8fgo":"1c0054ac","1q3rwutxn4q":"db07e2cd","1qg3j02pwyi":"65ef06ad","1qkdihy86q5":"a3949106","1qm8jta4plv":"f6e6a42b","1qrkk8xce25":"02ccd24b","1qtnbfctom6":"5d826eb7","1qv9of11047":"6e90e85b","1qyvxcur43e":"19f79f52","1r0oivj8a0w":"bae9472b","1r5ji6k7fr4":"ad574162","1r87ppiudi1":"290e5bbb","1r8am1huina":"00b1258e","1rcxakpq6j":"88d76759","1riahxebb4k":"6b25de21","1rjwthbufn0":"2e442a5a","1rkw4yll3m4":"16f06375","1rlbz3uoq10":"357a36ef","1rpb9xc45tu":"709037ec","1rpmyz5dygn":"8d4ae7f2","1rq3174ei81":"02a9214a","1rrwmpen9m9":"dfea26a4","1rskeviw7uc":"ed23be2c","1rucuk0imo2":"6928bb27","1rx68rc3y7d":"1dfd9df0","1ryxw48r77o":"d8872b82","1rzy6sz8hd7":"c05f891f","1rzzxf4d8xt":"aa2ad6f0","1s2xu5mima5":"eeea49ba","1s3g0j1amne":"b005851e","1s72hpgtjsf":"27920e26","1s7gj0oeeu9":"2d1a37c1","1s7kt7yxuza":"f4685925","1s7p1147ahq":"c3ec3031","1sbl7ceb69v":"c0dfc6b6","1sg3e2v16os":"ba4fc66e","1sg6ud2skb3":"067474d1","1sgadsbjavz":"cf44ae02","1sknai8nqyd":"9a2db856","1sl9ipv0uco":"a1196cc6","1slf1wsjlkg":"0938d232","1slwlqnnfbn":"f217decc","1spspnf4gyc":"85754d0c","1sq444h4701":"476446bd","1srtvvj7vn4":"9f47547a","1syk9ylz9f5":"ba09853e","1szrgedb4mn":"85cd3343","1t0ku9qc5ey":"97b39bab","1t1bhhnr7u8":"554e480a","1t39qufzug0":"ebea6c2b","1t42et5b8iw":"90d836ae","1t4buf6g6bv":"ae71f153","1t70vcgtxfq":"d7300a92","1t78ys2t53v":"f1d9a612","1t7ullo2dt8":"8fb2f5ab","1tahskz0uzj":"770ed956","1tb4fpe820y":"88b65f9c","1tda4x3sebe":"6656e1df","1tgeudpdodn":"ac457e90","1tji710vmf3":"ead60f05","1tkknk8qeyf":"b9789443","1tngqz3skig":"f0348aa3","1tw7guz70yk":"fab5a4c4","1txovf0ja3c":"1f2fff7b","1u12gb0onn8":"0cd87308","1u4w1ycf9lv":"95fb2948","1uc7zt2nzs2":"83099f35","1udulk1rbpk":"4f2d1529","1ueow3sko8l":"524b9ba5","1ulxz2f7tq1":"8d37b4b6","1up39ylqlbf":"49f12d57","1uppf017aqo":"c9ad2fe4","1uuim5ikxw2":"6ab56df3","1v1jsddlgww":"9e43e5be","1v4ynxg2vmx":"92326ba3","1v5k8smai2w":"88d76055","1v7w4ygpm1b":"592c4581","1v8kxo75yyh":"48542281","1vgs9tw1ye8":"77b2cc5d","1viqhnphsz7":"0b383eb8","1vjhllxre6u":"760e4904","1vmq3c4akov":"b01b1e13","1vny60927i8":"9adc2d37","1vpqmec707n":"fcfd070b","1vu6nv3v31s":"8a741866","1vugn2z2fg9":"3d55d908","1vvlvlgbhcb":"b942eb62","1vvtn2ckxi3":"56f87d87","1vw3n7p9ymc":"5ffd84bc","1vwog9iip62":"26920420","1w1de5u62s2":"7fe8f780","1w1qwhy9oa":"3d8184b4","1w505mccy3j":"a30a4885","1wdzup5uncn":"706005cf","1wgmekdgw14":"587c1d28","1wic9daa5l0":"c7f1255c","1wji58pikkp":"6ebcc341","1wkuv5tqyww":"d64ba5e8","1wpz6dno0oy":"b03c5909","1x2vp8xt1jf":"0525a74e","1x920vpuq47":"3e2535f4","1xg71bedagu":"5c6ac757","1xij5mcsfwi":"6538ef88","1xkdprj1l9q":"994a24f8","1xkgaee11n6":"9b8e4de6","1xkzs7q7s6k":"c47be0b7","1xni3oqx7yr":"3ad2a683","1xqnqe5z0px":"5dae6a4a","1xupupdueq2":"0eaf4d54","1xwd7wwtrbo":"8a9f00ff","1y16in0u89u":"0437b681","1y2yo1uqh2v":"abd071bd","1y4v39tn5h3":"208a763f","1y5us90tqf1":"ccf1d93e","1ya96g7rdcx":"26e873ab","1yb4ral9l82":"9b019397","1ybivoogwhe":"0bc0d96c","1yczc063ul8":"2ae83d21","1yinvl70ig":"fe82be42","1ym2m90qqet":"8ceff02d","1ymi6aw1s0m":"71c64a86","1yp3d71uzg9":"cf109313","1yy7m29f712":"f34c6a27","1yyoudmeoxy":"0ff5b127","1zd2vnak9mc":"7499fed6","1zdfmmrxiqt":"f1836cae","1ze5jo6btqn":"150cec79","1zf9kebxmr7":"774b0e08","1zkta2p5alv":"ddc73e07","1zkycqfvbkd":"a56d2fbc","1zxaa421q7g":"b840e13e","1zy7sh0r5yh":"b85532f6","1zyltsv5e47":"8bbf4226","200tzzw7cvx":"68f84ca5","200x2gtp31h":"77ef52cd","205lgp88973":"7d161376","209qejaxunc":"546853d2","20dd4qoa3x5":"95af54d7","20eo6reaomh":"009e08b5","20i2y1wqhfc":"02a937d8","20puha0lw63":"153ab467","20ra8tdvj1k":"76a1a0ae","212acyfwkyp":"e25ba51b","2150b1qzug3":"ce07b8f3","2160y9uejt4":"4fc103a6","216emyphmsf":"528d758f","219ydx9i4zp":"5e3955bd","21dujt2ivfq":"71765a9f","21hkao1xpnp":"a41327f0","21i952zcs12":"efe01370","21ioemjk7hi":"80937395","21j6tm1bb0b":"00f69374","21p1voi69uv":"75b0695a","21rfbduunc7":"c14d9df8","21t0wk60z5w":"1c0465ba","21uo23l3cnq":"969e8bbd","21vuc79utn7":"a549f2ee","21y0flo489x":"134be39b","21ysab57a3o":"309e2660","21z6kcvswh3":"026c4b53","223ih2goga9":"5b58fa36","225ehmfb07s":"d4d892dc","226nwspf5i1":"226100b7","22945b3evue":"f1ba0dd0","229tm49n0z2":"e34d424e","22ephavj50l":"c16a50d1","22g26kjjl3v":"555d7f4b","22guu0fx9gt":"290c8696","22gw7kg7sut":"b2311831","22h9w6uypel":"2c6b2c27","22htxbk7oaz":"fa20f541","22i97alsnxv":"415786f0","22la1db1301":"f60fc2bd","22ms1c7mbv7":"5571971c","22ojoglx766":"4346a575","22p77s8b2p7":"15500c7b","22tnq43pi1b":"772eba99","22vx5ozwd8r":"c99ab4bc","22w4o9a9197":"803d1599","22ymzlw7gaw":"676e0f92","233ma6doqyp":"f48d091e","236lscnplfl":"f7c50418","237i5lppmg4":"e73d9a34","23hvowzwvb0":"f8b4816c","23kqh0xpeps":"dd038984","23mbntpw0jy":"a70e965f","23sh2psmfig":"c1967571","23vp66t67wp":"88f24885","23vvmpb2s6o":"4041d79a","23xbp331284":"adc0ca5a","23xq6gwxlel":"1af8c585","23xzwwwgflh":"1688b1e8","240ih4zmlu8":"26a852c7","2483l8nsq9l":"28da3040","24c6twh037y":"eaab0f68","24cjtfty1vw":"2d22b5fc","24g2okpeiuf":"cf820dfe","24h6xsblswl":"1e3a59b5","24kzjmz9ngw":"a7faa3ad","24t8du847tg":"e64dce3e","24ude8byaf":"b8860a6e","24vzyc3h5bb":"f79577bb","24z9z9orga4":"97966f82","2517jae2pey":"f885b0bd","259icl99tpz":"5183fe3f","25ba0xaqot5":"3e6e9fed","25cif56svh":"827b4de9","25kfz37lecr":"c4f0edd0","25kls3su9hf":"b89964e5","25l785lkwsg":"7e12ab1b","25pc9rsrdxg":"ac3391cd","25qrfhou3n8":"6f6fbc53","25ui2z2e2oc":"9bc465e3","25vmilakygr":"e11bf86c","25xhoq1m7y":"8b910926","25xldysgnld":"e67b4a50","2669qw4qbnc":"2c6a9bf5","266puttz1px":"8666915f","267ruw8y7j0":"aa75455b","26a87earhwk":"d79ce5cc","26c1tzs7ffr":"cfee693b","26c8w22ew7u":"8b99e6ef","26cctqxskav":"5c5c73e8","26i8y710fks":"7f008f29","26icpm5g5qy":"16fd0b36","26m5h8kyqo":"ba68f8ba","26mgo2ng2zf":"0f083b1f","26po9q6oi6k":"d64e69f0","26q3fdr70j9":"ee2058a4","26s3mczh7ri":"fc483031","26vvyttm3pv":"fc6b8f93","26y10kiy7on":"8b2a3bc8","26zdj88fa4d":"f27e078b","270brmzzcki":"5fb1dd09","270grhqtll":"e31a5ac6","274pjjjzzbg":"1a6b8266","276wssqo9j5":"5b361d61","278g2598mgy":"875e96c8","278g3lk7zik":"950ca5c6","278trr6l4ir":"37592e51","27eixtig5hr":"46a3e2bc","27ffqitwo2i":"e880fe9a","27jp3t7gdcm":"87520d01","27mz1kadsh5":"215d63f3","27n57kmfnrf":"d4b61768","27neaxlsr00":"7b631ff6","27oulhz0xvy":"ebe2b0e1","27s7olhu0tl":"6b5d7bbf","27sz5si1dl9":"87e749d6","27x9eo69ipj":"b2596351","27z2re2xtg6":"24a9d35b","28783z0q5ue":"32173ee8","289yj9373ow":"a8abfd4d","28d5tfcdui8":"5e13de68","28h8x8jcz60":"67e6576c","28lnx3afhlk":"35aa85e4","28lo8al7gvq":"b33af478","28m489ezyw8":"5263cfc4","28nr4yauj7u":"61505a0d","28qjrw8baik":"49ba904e","28qpkt6lf26":"f8650b1e","28s21n2o9kd":"8f89ec7f","28uy0j6mh40":"b1cc6dc6","28w9um5sxn":"e423c648","28wckfqymzl":"d6b88adb","28wi2stfozl":"d2d23e3b","28y6yvq0rgp":"9d1c79e2","28yoc15l28b":"55227cba","290jctpx0cn":"80b629a7","293qe4dzvdt":"8b340f56","29bbnfnt6aa":"a59fcb5b","29c3plpm756":"4c78f8a2","29cubez39qd":"0bdfaac0","29gk0x7zd42":"81690cc5","29hdqh9irts":"9b3291c6","29j8ec4oj7k":"c337f3cf","29k1fzweft9":"080e5600","29kydvg51a5":"e2502e73","29t5sfhtmrb":"908e9b3f","29u7m9tp9l2":"1c495df0","29zmrmu6vj5":"2443bba2","2a4pl98pr65":"caa1b1aa","2a8208vc1fi":"3947e998","2a87vvf4x0p":"9d0311cc","2agwlhlw646":"103590ed","2aj1d8xd2el":"7b22e066","2ajhajso79e":"04f708b9","2akfkqoq3ug":"12b74d3b","2akyrw0wb93":"2d18b3df","2alf92ww10h":"f1a8e2c6","2ap5xli9dfv":"8d9d2775","2aug7wprn3n":"f1679409","2ayi9t8pdgg":"47c9ca16","2ayk83njjgi":"27f35ccb","2azjc1w0pk7":"e9d523ee","2b5wl56n4xc":"f2b0a15b","2b61pp619kd":"11992ffd","2bbm83xbiwf":"3f5317ad","2beo7kf7a5h":"b2f13dde","2bh8nmt0az6":"5ca018bc","2bj3ay4qt25":"4c4c6bf3","2bq146gq1oe":"ccd4519a","2bq8v6d1de":"1a46cc09","2bri63whjle":"3e9e2541","2brljwz7oo7":"72601639","2bsivknf1is":"63f70e74","2btdo3ajtzc":"95786743","2bvjy0t8hga":"6423a5ef","2c01c9x206f":"119d5cb0","2cb6btlw2a2":"b0de5b30","2cf2hicsjhv":"d5c64acb","2clkk8jtfse":"be1b2be7","2cmgdc4lo37":"f2714463","2cvs3r11vb":"62d564f7","2cwslhomvp3":"ca153d9a","2cxsn8wr2m3":"a967b7c4","2cyiepj3of":"6053fff4","2d27j6wljhu":"70ba921d","2d5g3z1xv35":"dfd501b7","2d83n29l5yi":"ffbce5e9","2da3d1eej04":"4b7a8798","2da3vpmeaw0":"c5dc1005","2dclqccv0yn":"f7ca4e36","2dcws8oh2e9":"e42d457d","2do7iv60scc":"7b196041","2dsjhrxogma":"555f61f7","2dsssjcbhos":"7b7ed000","2dtdnxk35kw":"450bfdfc","2dugduzgabb":"e73766d2","2dwamm90mqp":"b2bb8b53","2e0g8198x09":"1104351d","2e5iujljfl3":"120ffb10","2e6k18zpq8k":"98c2bacb","2egnesu9fuz":"4e65d3d1","2ehqdyojgaf":"0d03c226","2ekb1kmcmi8":"8952f315","2el7y5kl1mm":"3140ca7a","2elgqrvhkzw":"ab251ea0","2emnx91w5gz":"cddc5c4a","2enhpz1k9ox":"5f3e78b4","2epn20g357y":"6fd3b7a4","2evf0kr6q7f":"da1f19b6","2exfhpu495k":"b4a13f20","2ey1nufl9wd":"3c74e0e1","2eypj4g7x85":"9f34eae8","2f2ifb5f7m0":"79fe4842","2f5sfiheed1":"4176c925","2fb7uyca64d":"06070848","2fcibck22jv":"a9d5cebb","2feedf7kfsk":"785f00d1","2ffr9jdz4e7":"caf00e1d","2fgktab982o":"2f1c8c73","2fid6gei13x":"e2d6ee1a","2fienp0nkko":"189962be","2fkaqit2wpy":"4cc19223","2fleq9ca6wb":"fe060216","2flqlv6r8tz":"c19dac51","2fts1slky2m":"3b9109ca","2fv1v9xwkbd":"0299dc7f","2fv89cjc8y9":"04e2b1ad","2fwcsha5j1f":"e3f5d874","2fx2o91qibt":"d54ba0d9","2g2aj8zfppm":"d5cc6fe9","2g3ghhb93vq":"3b539d96","2g746ob5a1z":"ff53e33b","2g87npcuvg9":"3b346723","2g9n7j3a3e0":"ff04fe7f","2gc1iheoapj":"03f27b11","2gmze728rxb":"2f519b01","2gnfmgf2ryd":"7be4e575","2kbwzrt1vt":"5baa76cf","2lbpp8csw7":"b5babd42","2ml38uv2gk":"0099e3d9","2o3apmhq98":"e2fb5137","2prdrbxhh1":"d4dd50b1","2zqgjxu16f":"8c30284b","33lj0dribp":"27575587","3c4h3g6yyd":"af476cd4","3e6jue4cxe":"50c41d3e","3lj0c57rpu":"c7f50392","3lsot2zgn2":"bebc972c","3ogg7yay2c":"86015a5f","3oiw0sxn40":"db01e11c","3rg2i2jkim":"88d19b73","3v5ynxqrhs":"2158e04b","3yrne2ot9u":"07a7d5c5","3zvld1j6vh":"6a24a277","416ri35ko":"00759084","41qp6e5kj2":"ef265a1f","47ag945o3v":"5740a765","49z4c7txay":"33c052de","4ds72pwotq":"09a49c0e","4ici18wof6":"cbe6ec9c","4j12nivx1z":"369aaea6","4lwzy11eaj":"6c6b0699","4myijeng2k":"875a9866","4ne5uz5hr0":"52cee078","4pq569y3oe":"f24bbde5","4q8n2nahnh":"69e9c887","4s9x9p58vl":"2f1f7261","4uch38e6xi":"a4dfa8b1","4w9kqg3isq":"ad79c9b5","51p6w1q1u8":"724622b4","53w64b6d02":"512df5db","5bjptadnm3":"ba8db1ef","5epu06vdl5":"fa898293","5g56tp7h6t":"1f0ba453","5jpaxq7gq3":"de2614e2","5lewyxsfhc":"6989ea95","5pdbq6drmy":"1d4d6845","5syr877mhn":"578eedb5","61flfll941":"277c25ff","63otsqwrp6":"5efdc97f","64lykg52np":"f896dbe6","65au5tcwvb":"ff1643db","66fkcgd4gz":"427f6337","67odzk6fqt":"095696ed","68iuu4kr7k":"a7151087","69ds4h3v8p":"2d6b1419","6a9o01sx88":"d14e8340","6at029dm3v":"72cbc28c","6caqcq2gkc":"ee49903e","6cu9udohiy":"0027e36e","6dmh3p9ffw":"c2545875","6n1u5ua02r":"2240c24e","6ooxhdjlwr":"2529ac0a","6oq08bocz3":"6983cd69","6r1lnlyy7x":"a762adff","6rw5208bm1":"76b3a457","6s8oty4co9":"dd975309","6t14xvrn9y":"3baeb4bf","6tnwvsn6ta":"be76480a","6uhgqlmxjw":"89b5bc68","6ws56j204":"795fc178","6x10duai8s":"0f720b86","70bhbyxw01":"ea5baf5f","7burs1f7nh":"2616102f","7cklgdnk7p":"9b40d358","7gazkb6m0i":"7dfd590e","7kehv5fg4s":"5029d14e","7nn2et2krj":"f2ae637f","81z6q8ytu0":"c50b22af","82gw27x8ik":"0cad99f8","82qhcgrbo5":"7d93b220","82sds7gjga":"08642286","84l1n6io9n":"8eefa39f","85s1li2ick":"668ec8f5","86gqofkbkq":"06a7a0cf","87tdjfl9n4":"5bcbda31","8g38beg5o3":"ba7b5c19","8gcv8fk03v":"b1667c95","8iulxjbkyh":"966d4008","8jcizmybsg":"908eab22","8lb0jri3rd":"40d3678a","8nknlrnrfe":"1b0da076","8t1kbw27ue":"78957260","8u3oaeiacb":"a3afcb7f","8v9sux9zsl":"3dce9e27","8wdnluwjjp":"12f744d0","8wr18wi5p3":"035582e6","8xfq3a0m6u":"b908e3e9","8zjjzsysf":"6f782092","90qhjnm8o":"13a7343d","9379xz04ut":"7e954ffa","95zz41hfen":"85de2498","96xjz7vq7e":"889ed6e1","98gghd2kc6":"bf9a3050","99encwv0ar":"9aa7a78d","9a1yv91s7i":"852dc490","9e7q8hzw8m":"2e95733b","9hgtvjo7na":"8da94345","9j7sctbq8q":"56c433fe","9kz23fhdx9":"bfb066c5","9ms7qsgbqz":"9376d85e","9nnovy7pjh":"d012db74","9r8akeqo7t":"dd181e63","9rzrqyv3te":"0879293d","9vs3ove73a":"0f5f88d5","9yrd26ct0v":"11a4598e","a0bcem59ag":"ca60052e","a1b2mcd67g":"5dfa333e","a86q2h67jm":"1a7f422b","acjbajjgmk":"381072d1","aft9zo51s5":"d2329066","ahfg6w781t":"951063ed","ahopyhc7ef":"6ed2c718","ai2xu31ghr":"46d7243d","aj3gv6ff4o":"f0b24d7f","ajdxj8sksn":"ae138edb","akmkj3xukl":"e2df992c","al17o5izo6":"ad143b30","apfpq6090j":"d4c9b3f2","ashvrunwgi":"eadf0ea9","aur39hqsuq":"d4e54a88","b0b4zx8cbt":"4b00b810","b1pyljklp6":"3eb530a1","b39x7g5okx":"aa517f62","b5d8srqm9r":"3dbe54bd","b7023mh8ta":"cc8b1b4d","b77r2eak7t":"86458a50","b8afwksdy":"7592b908","baxd7xa1yt":"3584ce09","bbzz14pa58":"4a778db5","bc4ibvr6bx":"8eacc018","behsrgcchm":"22444b3a","bkc319y0ek":"a05682ab","bkz0oo8hbz":"b238f48a","bq1rzl2l5x":"cb46a0ab","bunpqska67":"19bbb9f7","bv9fpa4n20":"d2dc3bf6","bwq4x9r7x1":"f219dba5","c4ydfyia2m":"b5f91f91","c5msqsioxo":"612e0f0b","c9qtwdoj0i":"1b9c09a8","covm4wwx7h":"1c1a77f6","cprsn8qk8o":"b5d7a1b2","cqnvi3gk8s":"18239260","crpxlku2dm":"30c2bc5b","cu0875uc1w":"904cb965","cxetmjnrgr":"1f0694cd","cygiufn9s9":"a0bc03c2","d2dvs6j0b0":"ffffda47","d78gka5heo":"ab9e100b","d91xxgo2fw":"843edfe6","dcgub48n8x":"fdb45cf2","dcxunisbf4":"4a325696","dds1kf8hgh":"9098acee","ddycfnhmcl":"089b430c","dea6gj27m":"fc644771","dil697rzym":"4f2a072d","djuhi2fvbo":"95059444","dn9blbshci":"15407f55","drl3i6zsr8":"41e20871","dsnuhq3t9":"b865f2be","dy8n3bbpmp":"ed1d405d","dzhznsuoc":"191ae588","e0ee9bbq8a":"775e6892","e6xr951u9x":"cfc7540e","e9lrxusbvr":"77619347","ekdgre20dc":"ed0ebcdc","em0a5nv395":"c47992a0","eobzjtuyp0":"eb24fedf","exssvqc9c4":"7e4f557c","f75lghk4bw":"1494bcd6","f7jzjd0u6a":"910a10f5","f859tfmiqv":"bf529ff4","fcg7d226hp":"29e00307","feas5xm9bc":"75d2b791","fg3bcdky94":"d175add6","fgvcfaxxw5":"748c4d50","fhpmi7wh2k":"7c833545","fiu682fwbl":"adbd6262","fj77nuk9e5":"8f4a1db6","fms77c0hn7":"c6a4aca2","fou2r3kaxv":"98ddde5c","fss3qc9eub":"2efb4968","fts0zazclw":"bddb9ce6","fv9uq7j062":"579a20c8","fvvodczxdg":"31a534b8","fx120l0ste":"dee29afe","fyd9a3bjoz":"1e501aa5","g0a8qv1gc8":"f6b0de55","g61s69vm99":"59146986","g6vbekb5b5":"6f0e7010","g9yllxg31l":"2479432a","ga96vctd4h":"bde9daf3","gdyyuh599y":"8426d649","gjf6zswpvg":"ab05b031","gvjjtwqn3q":"ecb0e55d","gwkame9nmw":"1a9227a7","gww1tc0u30":"f1877a6f","gydlml0zxh":"348ed9ce","gyipj8kcj7":"e8a21c12","gzh80xi7rl":"b4448255","h0s0woepw2":"b1c58893","h2b1dusz81":"88b4ff47","h2dsaxm33x":"942ec486","h9jf1gncxq":"219ab550","h9ssbrcidz":"0fea6392","hdk1cgfez0":"4b76b7a6","hgh2ej7fqo":"10315be8","hhgpj1padh":"7e20c369","hm7p9go6w8":"b097f3cf","hnf1ff4s4g":"c19e94c9","ho5xdb41mc":"6ef1313f","hofurimf0f":"0211627d","htxa9jo1rb":"e47b17f7","hz7a7abmev":"1566bb6d","i5p0g4gjtl":"cd518a18","iawqddhxr4":"b3dcf4cd","icjthpn3du":"a52ee097","iecxu5ok14":"c3215e54","ii3p2qrzog":"6993e6d4","ij99qe3dqq":"10a6f7ae","ijzwfsnr":"dc901d42","in7gvhvusr":"2d3c49b4","ivbl628bgd":"b914fb0a","iwohbv0jz9":"bd53d67f","iyvx117h7a":"0b4e6788","izdp8hceh0":"aff357ff","izxc3233yj":"f8f8a49d","j2rre6xsar":"ec8732e3","j6huxhjjqt":"76e9e1c5","j8966yqwzm":"c88884c7","jacahisqfh":"17bf4fde","jgrb8yje13":"552f7cca","ji39zju8gz":"83aedb8c","jk5v673bz2":"58051dde","jm9gnt3a1q":"8b0f45a9","jqlr94iudl":"41c08014","jrowivqa31":"ec85ac43","jsolt7s8wr":"ee94936d","jsr7ryrbrj":"92877b40","jtnwtwpt26":"dfe644fd","k3mqizligk":"56c7a8a3","k3rv7ra1cs":"3921ec5e","k64sb785gy":"4adc5870","k80upfrcac":"3cdf4572","ka4v41n7sc":"0d22bb90","kga1i8xpvo":"059577d6","kha279t56d":"47c206a7","khafnt9g4t":"bf2dc21a","klqdw1l27z":"ebe03eff","kp2v68m7t8":"067b1a62","krffbitie6":"8b7c990d","ktylcuzzvj":"d9b22ad5","kvbzrhoi4b":"07322ca4","kvy9isyklp":"6804c4cc","l123e95jev":"bc115b34","l3awzvfytg":"d210b373","l5951fh9b7":"a8448c48","l81w9qwu9q":"6f1733de","lenmgj45gr":"dba5a57f","lfv4od7642":"bd70ff87","lk6dufyurj":"e6e75cf9","ll28og0p5j":"6a639c62","llc3240p8r":"8a445d41","lo14rgy8mz":"cb852bf6","lssdx7rw2":"219cb312","lzzdp1ovzn":"82d8712f","m1v6mlm6e4":"e7f26deb","ma8c2x0mo7":"ec9a058b","mhpx2q6pcs":"03b44979","mmhpt3iku4":"e08390cd","mmm6tphi45":"053fdb0e","mn84w1f2hq":"2372daf8","mu9qw7o385":"34cb921f","n0xlc0q0js":"554a9344","n1pknnsy2s":"31082060","n2lzeotufj":"c8cdadcf","n44dld9jmf":"46c9d7a5","n4831gow3j":"709a08f9","n4f3ml0yb9":"715c5099","n4k7i4c9ef":"aa1496fe","n69c9ncfaw":"6846846f","n6c9omvniw":"f48fef42","nctia0jp1r":"75d6962e","nfoxyiolqj":"f6237774","nfuuf72c3j":"fdc1c6b7","njwqqmahym":"6afeaf9b","nkaev0ebpd":"f4f26b11","nms1ourtu6":"56210408","nnv063xyw8":"8946e864","no4fsy62ym":"9886a844","nsd771ltkx":"61ca61d1","ntoksgrscs":"c87ee3e4","nwgjmkvf65":"430f91e8","o04fbpuszv":"909612b2","o1i4h45gbs":"0d6727fb","o1pp6si7p2":"dcabbeae","o69j5jfxb9":"bcdf5d39","o75rzk20gd":"f7e288a7","oaq3q1ylho":"637ed570","ogwev9j8it":"ac0f6da8","okce1welwr":"72554245","opanccnw2s":"511d310c","oq806984d9":"49006a22","orq7qux8w3":"47ced629","ovhmb12jql":"73a94226","ow0dcdr5ks":"854acf0a","p08bb2e0rf":"9b24103a","p0lsa87iwr":"efafbb8a","p539epjq5h":"22eec9f4","p9jna7tu0z":"3814b23a","pa5zb4494g":"bace38cd","pg6rrhw2ye":"4471344e","plzgwov5ia":"9b4e3732","pmhpvj6mcp":"e737b0d9","pngs2ijidj":"548d5ec9","pntbk0ms2k":"2a680ee8","pnu3xqs42x":"2ef1f6af","pqprwdri0h":"46fa5b81","pt7oy0v56w":"65bd1339","pumvk1frmt":"3c64fef2","pv7kv92ijs":"f146504f","px4jy4diip":"72919d46","pzzhf3ho00":"164e3639","q2ijmmynei":"60e4f7d7","q3b80jq59z":"6d7eb76f","q482u66m51":"2f6b16c6","q5il1z8bme":"a182b3e7","q7aextlxey":"87666d21","q8efujju0y":"02cba788","qbqk01tstr":"09a1233c","qdye0wuosu":"7637d44a","qea9qr56x8":"03264c63","qjn2coo9db":"e438c13b","qlm0k11jze":"0dd5362c","qlweia37o2":"04302281","qmgghej930":"f70f22b2","qmvq7eot2i":"9bb9f728","qn7qfau0jf":"27ef5566","qne97ohsnb":"d7ceab01","qyxmtldqu":"69dcadcb","r2crgzd7c9":"2acdc0ca","r714frlhg":"434a3a39","r77nt7g0ib":"8418d983","raejfpp6a":"dcef8e3a","rb1a8w758c":"4c014f7b","rgua37le6h":"a4c90895","rhvhy6k4wx":"98a87eca","rinreqfi48":"8ea2aa12","rj69rrfa6b":"215fc55d","rlxc0lqkqo":"7218825d","rmwilrdxcg":"2f703624","rq64dit36j":"b86883bd","rqaab8gzay":"2514d1bf","rqrtrwwd97":"365dd789","rw2m7xi7zd":"77d728f2","rw5a4ufciy":"390ff3f5","rwpycs3uy5":"c7309080","rxhmwult9d":"f990a0fe","s0iu80b1qd":"edd6bca3","s6elnt2wqg":"a9ca1b30","s8d8gtmro5":"26ab7a91","s9sxbku9m":"b058c72b","s9v4r67495":"1f510cbc","s9vrzuts9o":"868d444f","sevi59t7s7":"13fff3da","sio13xsjtm":"348ee86c","sirqmvdmzw":"90ee2ae3","slq5bkbp40":"74a55090","sm1coxml9f":"7002ce23","soevdw2qbp":"d99fa18a","src8sn901w":"23c58994","su3hxn9kto":"3d973983","svhdg75uu9":"567c467c","t020kqzfg9":"3ac56bd2","t5rdica3fn":"35affd98","t7ab1wax0z":"9c06ccbf","t8jmd35g66":"f9931d30","t95bo04qzu":"f30e9ad4","taqdefr6eq":"df0ce860","tihlm61scw":"525dd3c1","tj6dtmc68r":"89eef672","tl8p4u9urb":"3ec8c058","tmkyf43nzl":"f781ccd3","tmzgj7fbsa":"99b507c1","tpl7eplcov":"ed43d0bf","tr1i91tx8u":"7b2d7dc0","tuoe6p76s0":"99f4fe98","twcg4vban0":"85f11976","txrfk9xo5c":"0bcc069e","u7q3v7b56u":"5a074ffc","ubjmkszru7":"25fcf954","ugtds6odv3":"2352d14e","uhkxq67zbo":"166fe7bb","uk907yb3bk":"4a68a56a","uqa40te96p":"e5bf9bb5","uqjyou8dyu":"b4e822b8","uvsb2lt0s8":"ceafec03","v2wf1i9u3e":"73502abc","vebktdxno9":"3ffbf0c4","vip9rv1t3l":"3189dafe","vmqjy2veok":"d109aaf2","vstc5ou336":"2fc3bc08","vzlvcpt8e9":"9b7a22ec","w0ysvqmprs":"b7faf16c","w16hapdrgu":"11089495","w2br68opix":"ed039234","w2sqe7mumh":"ab5e8bba","w4yg58j028":"acacf644","w6ruqfixa0":"0780b888","w9b7oge5tp":"f3d3dfc8","wailc16ann":"961fc5e4","wbifk0vacg":"66bca56e","wdhhabdiom":"5f5c7672","wedq4x1lw5":"8bed7aab","wej3d9uos2":"8f36a1ae","weo5hkkaz9":"b20fb258","wg4j718x5i":"d046e525","wnxnuphgk0":"0125ed65","wqbovuqcwt":"6c54ff04","wtsikkf5z3":"593a80ee","wurb3jqgbj":"de1e3b16","wuw8tvqff9":"ae5c966e","wuwh94xtib":"9630dc69","wwwg89il6w":"e61338f7","x0abcaoo8j":"85758400","x5cyuyulkm":"221b2061","x6uprs7kky":"54fb1c2e","x6xibyilu5":"6b8dd622","x8umkmq9zy":"d02db2b1","x9izqsv1sw":"78c8aa8a","xadn8g4u0d":"0cb8ca51","xjpovqsmfr":"d3ae844b","xkc5i9gpxt":"8df21898","xn5v385cjj":"cd92f041","xqfd2c6igk":"1afd53cd","xs6c0ksaa9":"63beb41b","xt3htn4o8b":"e54e6590","xxhigu2tql":"3067119f","xznedj11e4":"34b35917","y05x8hvdd9":"130d24a1","y0jir5wuro":"54797b44","y7cs967pma":"06239881","yi7o9xf1rp":"2c836e2a","yijjlp2s86":"9c9e6acc","yiwy05b3gb":"44d07059","yle8faw74r":"485002bc","yodop85gxa":"b36c3b63","yr4b83b5wf":"a6ac21cf","ys9ovgruaz":"96135b0b","yu77o01yx9":"a3fb4440","yvvdnhw2sk":"8355acda","z4u4utsdtu":"3e4bbe12","zao857lfxv":"6117c8fe","zcgfk5zn0i":"9369ebf5","zgkiiy9dju":"93346e58","zhw6g5udv3":"91c6b9dd","zk7d98nch6":"bfeb3423","znfzzesqk1":"0d83e0b9","zs0whooz74":"026adf14","zut276xfk5":"9f77f7f3"};

const SCOPE = new URL(self.registration.scope);
const abs = p => new URL(p, SCOPE).href;
const voicePath = k => `voice/${k}.mp3`;
const voiceUrl = k => abs(voicePath(k)) + '?' + VOICE[k]; // where a recording is kept: a new recording, a new address
const INDEX_URL = abs('index.html');

async function matches(res, sum) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer()));
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('').startsWith(sum);
}

// Fetches one file and refuses it if it is not the one this version was built with, for example while GitHub is still
// publishing. The sum in the address keeps older copies on the way (Cloudflare, the browser) from being used.
async function bring(path, sum) {
  const res = await fetch(abs(path) + '?' + sum, { cache: 'reload' });
  if (res.status !== 200) throw new Error(`${path}: ${res.status}`);
  if (!(await matches(res, sum))) throw new Error(`${path} belongs to another version`);
  return res;
}

// Install: keep the game page, Tower Run, manifest and icons. The voice recordings are saved after activation (see cache-voice),
// so the app is usable offline straight away and a slow connection never blocks the update.
// If one file is refused, nothing is saved: the player keeps the version they have and the browser tries again at the next opening.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const files = await Promise.all(Object.entries(SHELL).map(async ([p, sum]) => [abs(p), await bring(p, sum)]));
    const cache = await caches.open(SHELL_CACHE);
    try {
      for (const [url, res] of files) await cache.put(url, res);
    } catch (err) { // The device is full: leave nothing half-saved behind.
      await caches.delete(SHELL_CACHE);
      throw err;
    }
    // A new version waits until the open page asks for it (offerUpdate in index.html). Copies saved before
    // 24 December 2026 never ask on their own: players stayed on the old game, without Tower Run, even after
    // a refresh. For them the new version takes over at once, so the next opening or refresh shows it.
    if (!(await savedCopiesAskForUpdates())) await self.skipWaiting();
  })());
});

async function savedCopiesAskForUpdates() {
  const names = (await caches.keys()).filter(n => /^ielts-tower-shell-/.test(n) && n !== SHELL_CACHE);
  for (const n of names) {
    const page = await (await caches.open(n)).match(INDEX_URL);
    if (!page || !(await page.text()).includes('function offerUpdate(')) return false;
  }
  return true;
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => /^ielts-tower-(shell|voice)-/.test(n) && n !== SHELL_CACHE && n !== VOICE_CACHE).map(n => caches.delete(n)));
    // Recordings that left the game or were replaced go. Those without a sum in their address are checked in savedVoice.
    const keep = new Set(Object.keys(VOICE).flatMap(k => [voiceUrl(k), abs(voicePath(k))]));
    const voice = await caches.open(VOICE_CACHE);
    for (const req of await voice.keys()) {
      if (!keep.has(req.url)) await voice.delete(req);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  const d = event.data || {};
  if (d.type === 'skip-waiting') self.skipWaiting();
  else if (d.type === 'cache-voice') event.waitUntil(cacheVoice());
});

async function post(msg) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  clients.forEach(c => c.postMessage(msg));
}

let voiceJob = null;
function cacheVoice() {
  if (!voiceJob) voiceJob = saveVoice().finally(() => { voiceJob = null; });
  return voiceJob;
}

async function sixAtATime(list, job) {
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (next < list.length) await job(list[next++]); }));
}

// A recording that is already on the device, if it is the right one. Copies saved before 24 December 2026 have no sum in
// their address: each is checked once and moved to its new one, so returning players do not download 31 MB again.
async function savedVoice(cache, k) {
  const hit = await cache.match(voiceUrl(k));
  if (hit) return hit;
  const old = await cache.match(abs(voicePath(k)));
  if (!old) return cache.match(voiceUrl(k)); // moved a moment ago, by the other of saveVoice and voiceResponse
  const right = await matches(old, VOICE[k]);
  try {
    if (right) await cache.put(voiceUrl(k), old.clone());
    await cache.delete(abs(voicePath(k)));
  } catch (_) { /* The device is full: the recording stays where it is. */ }
  return right ? old : undefined;
}

async function saveVoice() {
  const cache = await caches.open(VOICE_CACHE);
  const all = Object.keys(VOICE);
  const saved = async () => new Set((await cache.keys()).map(r => r.url));
  const before = await saved();
  await sixAtATime(all.filter(k => before.has(abs(voicePath(k)))),
    k => (before.has(voiceUrl(k)) ? cache.delete(abs(voicePath(k))) : savedVoice(cache, k)));
  const have = await saved();
  const todo = all.filter(k => !have.has(voiceUrl(k)) && !have.has(abs(voicePath(k))));
  const total = all.length;
  let done = total - todo.length;
  if (!todo.length) return post({ type: 'voice-progress', done, total, complete: true, fresh: false });
  await post({ type: 'voice-progress', done, total, complete: false });
  let failed = 0;
  let lastPost = 0;
  await sixAtATime(todo, async k => {
    let ok = false;
    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        await cache.put(voiceUrl(k), await bring(voicePath(k), VOICE[k]));
        ok = true;
      } catch (_) {
        await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
      }
    }
    if (ok) done++; else failed++;
    const now = Date.now();
    if (now - lastPost > 300) {
      lastPost = now;
      post({ type: 'voice-progress', done, total, complete: false });
    }
  });
  return post({ type: 'voice-progress', done, total, complete: failed === 0, failed, fresh: true, stopped: failed > 0 });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const rel = url.pathname.slice(SCOPE.pathname.length);

  if (req.mode === 'navigate' && (rel === '' || rel === 'index.html')) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const hit = await cache.match(INDEX_URL);
      if (hit) return hit;
      return fetch(req);
    })());
    return;
  }
  const k = (/^voice\/(\w+)\.mp3$/.exec(rel) || [])[1];
  if (k && VOICE[k]) {
    event.respondWith(voiceResponse(req, k));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const hit = await cache.match(url.origin + url.pathname);
    if (hit) return hit;
    return fetch(req);
  })());
});

// Recordings come from the voice cache (or the network, then cached). Safari asks for audio in byte ranges,
// so a Range request is answered with the matching slice (206), as a web server would.
async function voiceResponse(req, k) {
  const cache = await caches.open(VOICE_CACHE);
  let res = await savedVoice(cache, k);
  if (!res) {
    try {
      res = await bring(voicePath(k), VOICE[k]);
      await cache.put(voiceUrl(k), res.clone()).catch(() => {}); // no room: it still plays
    } catch (_) {
      // Not published yet: play what the network has, but do not keep it.
      try { return await fetch(req); } catch (_) { return new Response('', { status: 504, statusText: 'Offline' }); }
    }
  }
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) {
    return new Response(buf, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(size), 'Accept-Ranges': 'bytes' } });
  }
  let start;
  let end;
  if (m[1] === '') {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) {
    return new Response('', { status: 416, statusText: 'Range Not Satisfiable', headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
