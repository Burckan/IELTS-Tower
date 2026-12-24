// Service worker for the IELTS Tower of Cohesion app: keeps the game and Emma's recordings on the device so it works offline.
// build/release.mjs fills in the build id and the list of voice recordings.
// Recordings already saved on a device are kept. To replace one under the same name, raise the number in VOICE_CACHE.
const BUILD = '3d63ed56c6';
const SHELL_CACHE = 'ielts-tower-shell-' + BUILD;
const VOICE_CACHE = 'ielts-tower-voice-v1';
const SHELL = ["index.html", "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/favicon-64.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-192.png", "icons/icon-maskable-512.png", "icons/icon.svg", "run/cover.jpg", "run/run.css", "run/run.js", "run/rules.js", "run/world.js", "run/music.js", "run/three.js"];
const VOICE_KEYS = ["1022cysn1wv","105ixku2p4o","105mn9hvlf3","10buyo8qnjj","10cfy3kvadi","10dpai902yq","10h8gy9s9s7","10ih2min46q","10jd0zyo23l","10lmxb3x2qw","10nlnvg4txu","10od3pa0mzp","10oxpib5qv9","10qde3iwqhk","10v3nwzkoag","10vg9e76ag3","1147t4dwgyl","11490b200sw","1150vlyb1jf","116jcie4jeg","1173mdarukd","1178chh2qmw","11cyvih8dk4","11ef8z5qxnm","11g684irt08","11hbnn8xzwr","11htobidg4n","11mxgfscrgi","11ncd2rmzhz","11nejrjekrp","11usfjarwtz","120x7925s1a","12asbus1d1j","12bhep08vvh","12imghqaxez","12lisjjey0r","12rky3ygn5g","12vo7wdd996","12wu3mdu558","12yut7hj3dz","130zea2evwx","1319qs7fca9","13ap7gq2c8t","13b2dibbeld","13bar39r108","13cyymbir2n","13cz4x5drm","13d94w8dryl","13lil2louj8","13m8f01gu63","13pwpt8dfye","13rod4h6ozz","13udy5u6o4r","13uvy08jf0g","13v5p6p3g8y","13xhusv0jx3","13xxzuy7g3f","13yoilgek63","13z0oszqi3y","1411bv34asl","143ty9stwax","144f3xj4xda","14clhv32zkf","14g00y7kaj1","14i8k6o1ufe","14jmnug7ipy","14lck0zxge6","14le0joix64","14rfzl8p9rf","14tr9637qo8","14uop6ga17u","14v6t0xt07s","1502nr35zqt","153ebcdrb14","156pf674lh6","15g8alvuk6d","15h1uvlfu9j","15hvybizrwo","15jqj6vuxuq","15oq6yggwfs","15sna481fkp","15wqf9vtcc8","15xw9ttf1bv","16a1exuni8l","16c41p7fk7r","16dmhhq22ab","16hb8x4xjh2","16hi8j7ncb7","16i49vnxfw9","16l923fbg5a","16p3uvhkhe5","16qww3ne54q","16w9nvopzz0","16xuk9oawey","1717pegjz0n","172pqhij4bp","173j07j2l53","177pqsgqlin","17c7ifykbzz","17ecprio742","17gxhjroxhq","17ik9m5qrf3","17jkxcae7v","17ram7r69ri","17wiiriukmk","17x3xxs20dx","17xwyyiio5i","180ri0khi5o","18azn5n5m8k","18i0nuu0okj","18j92p9225c","18mtw2e4kcu","18n8v9j8wap","18oft9dbsc6","18qc2wxpu0s","18rwe83b61s","18yi7a1i6dt","1915uetl2pt","191ofsq78ko","193l2xofx1p","195noq3vkwn","1967uaxkcfl","19cztvqkbpi","19diiq0529p","19doxluvjnh","19ey8thn0h7","19lyu3lc3ug","19mpreyw5qk","19psn475ado","19q4g4fir65","19sf5cfydno","19w7oxx7h6v","19yu4b2qiad","1a1443pr8cz","1a3si943tir","1a5i7box0r9","1a9fc6gbo3n","1abq5mb94s6","1afgiwo99mz","1ainr67j0xj","1aj3qknxt32","1ajkzlxqxuz","1ap1298lmq1","1apd6z2igtd","1apqmmhpy7o","1aqlozvwt5o","1azgj4ui5kh","1b2hkyks9b2","1b2vr996i3u","1bbxw8c0r7x","1bdyosezm9x","1bfijxbfibw","1bgt1sgbtd5","1bhcdw6ff91","1bi1cc3wnzy","1bkoqqrfavf","1bngmb836fk","1bofqoaiwkv","1brm3xq4ytx","1brwt6wkspg","1bv4becdjvd","1bvfktqi8qw","1bw096artxr","1bz3sv55ap0","1bzve5iqheg","1c0jbm7ns2s","1c1eo06o4zp","1c5dqeqkp75","1c5mg8opw8o","1c62lcs66qq","1c6d2ko5vjm","1c6lrpdnefl","1can1d78t2l","1cbek0gbcps","1cjsaw08kad","1cl7ty6nph5","1ctripk1ufs","1cvmg7l93tn","1cxs56uv5gf","1d5aszydgpv","1d9r3q1qxcz","1danx3w8fsj","1dch4a1qmnn","1dffom19wv0","1dh2hpeavs","1di1vlv61cq","1djitv1dkj7","1djy2muzagr","1dnuovhem8m","1dovbu5czco","1dp0i25r7ys","1dqenkik14s","1dvu6htxg5x","1dxdp6kntiq","1e6ar3lz258","1e8h8q8llh1","1eckamv4vwr","1efs10wg47o","1efu6w01pit","1eghi2ihypp","1ekgyqc8wtz","1evcljbtsk2","1ez4uh0bw0j","1f3w80b5kpj","1f4t9zvm9nj","1f6tvkcpaj8","1f8dndg7b4t","1f8w0uh7370","1fcqi105wuu","1fdfyt6ey5w","1fdljqsg52l","1fkggr35a3f","1fmco56m8vk","1fpvp0sd5sb","1fqxcgy69ow","1fwaz0xndeb","1fx3ycabsdq","1g4htie92o9","1gavhzgk12l","1gf2a7a13sg","1ggjhyrvy4r","1ghcr6opiah","1gpzm3535m2","1grbp6bgvd","1h2kvlozung","1h79nlair23","1ha0y5ha2lh","1habemrzcjc","1hbvd235l4i","1hk2nk83e1b","1hl4mvf7cwc","1hmb31jllmq","1hpp9egtd3w","1hrh0684h9g","1hsfmdzqt0g","1ht37eps2uc","1husxiko67o","1huu6i3nbfh","1hzgin0f49i","1i16t59kwjl","1i8y90dlzwu","1i940aqlawd","1ibhh1y76tc","1ibownszwm6","1ihfyxwmtn6","1ihncge9l27","1im5z3y6l0g","1iqpm66xalc","1iue9pbeob1","1iyxvtojx0z","1j3mwsllyel","1j4x7knmpbm","1j508okhdwe","1j6u7v9hmjg","1j7lj0o5nxv","1jbfx8k7t3d","1jbvu1497ag","1jcr6ykapea","1je2c327e1w","1jeir85b9mm","1jeowp2q7fe","1jkfmtt0eym","1jl7llxsju6","1jlm9ux7rxi","1jmnb337x42","1jmq0t3p3jm","1jns8v1acqj","1jtsr6nwrjx","1jttgjagei9","1jzu1xw7ufo","1k45s5wf21n","1k7vde1pkrx","1k80wf4mx28","1kbwpoynkgl","1kfff2ma2e2","1kg7wwrgxyh","1kg8y52432y","1khvd2kw37q","1kkvjy9g74","1klt5ft59q8","1klypaj43i2","1kncialnhoi","1knjb6ll1it","1kox5eazbwl","1kp72d7fgox","1krcmkrbgz","1krgy62fhnd","1kwr5szxryd","1kyqdzgt5fp","1l1crugzqkw","1l4th1su1sp","1l53cf0giwv","1l5l9ny6ykl","1l6mdxv6uu7","1l8nou1e5ts","1la51b5jssf","1la8zhjsj7k","1lcql17appj","1lh4vbtn3o0","1lixpjwkpha","1ll3t665yeu","1ll98f766v0","1lod4jet0i0","1lpolvc7543","1ltplp6jjgk","1lvk2u7snoz","1lzop1p3pd4","1m1ru1vq6nt","1m2dl2quobe","1m3ba0z5ord","1m3flzgotx1","1m8kazikorx","1maahfgu4kv","1mbc4pzh8bg","1mboi25psv2","1mctqa255vc","1mcz7fj3c6g","1mfipbcv18y","1mlc5llwzaw","1mp3zp6l8w2","1mqv94qeo0p","1mtd68qgz6","1muutn9if6f","1n14dw77ev6","1n4dvldolp4","1n6q9w04zq","1ng2f8dcc7n","1ngy2dbn1oc","1ni0w0o3dkw","1nmsfnkdcj","1npfgsyx7h0","1nprnmsevgp","1nrgxg9ofa3","1nrm1x174ha","1nseurb73vj","1nw0r3nvy1n","1nw6ejj96c7","1nwvtzvu0v8","1nxndbppdr3","1nyvyovs0ls","1nz4eta0ut6","1nzn0myu5oz","1o0hqfx6ahw","1odrf3yt9rd","1oerk04zzwm","1of9hrfbvoy","1oh3hn8ray5","1oj647srop2","1ojlfsaza28","1os50pdhq1m","1os7n23kirr","1owe8r6r32q","1oy0wrloaiq","1p0i3kukue1","1p13jmsdb51","1p2somaf2g6","1p3asbt3p90","1p40b7iibg","1p5kzwhvg8o","1p9cf5f0gtj","1p9h7zjos2a","1pba2hru7vy","1pbcrno41yg","1pi8vqz6cok","1pk4fmjd3u6","1plkvoatqxq","1pn7bl5yu5v","1pr6mdmc485","1pyi0ps2s6i","1q0fg9kcbhp","1q3mj3e8fgo","1q3rwutxn4q","1qg3j02pwyi","1qkdihy86q5","1qm8jta4plv","1qrkk8xce25","1qtnbfctom6","1qv9of11047","1qyvxcur43e","1r0oivj8a0w","1r5ji6k7fr4","1r87ppiudi1","1r8am1huina","1rcxakpq6j","1riahxebb4k","1rjwthbufn0","1rkw4yll3m4","1rlbz3uoq10","1rpb9xc45tu","1rpmyz5dygn","1rq3174ei81","1rrwmpen9m9","1rskeviw7uc","1rucuk0imo2","1rx68rc3y7d","1ryxw48r77o","1rzy6sz8hd7","1rzzxf4d8xt","1s2xu5mima5","1s3g0j1amne","1s72hpgtjsf","1s7gj0oeeu9","1s7kt7yxuza","1s7p1147ahq","1sbl7ceb69v","1sg3e2v16os","1sg6ud2skb3","1sgadsbjavz","1sknai8nqyd","1sl9ipv0uco","1slf1wsjlkg","1slwlqnnfbn","1spspnf4gyc","1sq444h4701","1srtvvj7vn4","1syk9ylz9f5","1szrgedb4mn","1t0ku9qc5ey","1t1bhhnr7u8","1t39qufzug0","1t42et5b8iw","1t4buf6g6bv","1t70vcgtxfq","1t78ys2t53v","1t7ullo2dt8","1tahskz0uzj","1tb4fpe820y","1tda4x3sebe","1tgeudpdodn","1tji710vmf3","1tkknk8qeyf","1tngqz3skig","1tw7guz70yk","1txovf0ja3c","1u12gb0onn8","1u4w1ycf9lv","1uc7zt2nzs2","1udulk1rbpk","1ueow3sko8l","1ulxz2f7tq1","1up39ylqlbf","1uppf017aqo","1uuim5ikxw2","1v1jsddlgww","1v4ynxg2vmx","1v5k8smai2w","1v7w4ygpm1b","1v8kxo75yyh","1vgs9tw1ye8","1viqhnphsz7","1vjhllxre6u","1vmq3c4akov","1vny60927i8","1vpqmec707n","1vu6nv3v31s","1vugn2z2fg9","1vvlvlgbhcb","1vvtn2ckxi3","1vw3n7p9ymc","1vwog9iip62","1w1de5u62s2","1w1qwhy9oa","1w505mccy3j","1wdzup5uncn","1wgmekdgw14","1wic9daa5l0","1wji58pikkp","1wkuv5tqyww","1wpz6dno0oy","1x2vp8xt1jf","1x920vpuq47","1xg71bedagu","1xij5mcsfwi","1xkdprj1l9q","1xkgaee11n6","1xkzs7q7s6k","1xni3oqx7yr","1xqnqe5z0px","1xupupdueq2","1xwd7wwtrbo","1y16in0u89u","1y2yo1uqh2v","1y4v39tn5h3","1y5us90tqf1","1ya96g7rdcx","1yb4ral9l82","1ybivoogwhe","1yczc063ul8","1yinvl70ig","1ym2m90qqet","1ymi6aw1s0m","1yp3d71uzg9","1yy7m29f712","1yyoudmeoxy","1zd2vnak9mc","1zdfmmrxiqt","1ze5jo6btqn","1zf9kebxmr7","1zkta2p5alv","1zkycqfvbkd","1zxaa421q7g","1zy7sh0r5yh","1zyltsv5e47","200tzzw7cvx","200x2gtp31h","205lgp88973","209qejaxunc","20dd4qoa3x5","20eo6reaomh","20i2y1wqhfc","20puha0lw63","20ra8tdvj1k","212acyfwkyp","2150b1qzug3","2160y9uejt4","216emyphmsf","219ydx9i4zp","21dujt2ivfq","21hkao1xpnp","21i952zcs12","21ioemjk7hi","21j6tm1bb0b","21p1voi69uv","21rfbduunc7","21t0wk60z5w","21uo23l3cnq","21vuc79utn7","21y0flo489x","21ysab57a3o","21z6kcvswh3","223ih2goga9","225ehmfb07s","226nwspf5i1","22945b3evue","229tm49n0z2","22ephavj50l","22g26kjjl3v","22guu0fx9gt","22gw7kg7sut","22h9w6uypel","22htxbk7oaz","22i97alsnxv","22la1db1301","22ms1c7mbv7","22ojoglx766","22p77s8b2p7","22tnq43pi1b","22vx5ozwd8r","22w4o9a9197","22ymzlw7gaw","233ma6doqyp","236lscnplfl","237i5lppmg4","23hvowzwvb0","23kqh0xpeps","23mbntpw0jy","23sh2psmfig","23vp66t67wp","23vvmpb2s6o","23xbp331284","23xq6gwxlel","23xzwwwgflh","240ih4zmlu8","2483l8nsq9l","24c6twh037y","24cjtfty1vw","24g2okpeiuf","24h6xsblswl","24kzjmz9ngw","24t8du847tg","24ude8byaf","24vzyc3h5bb","24z9z9orga4","2517jae2pey","259icl99tpz","25ba0xaqot5","25cif56svh","25kfz37lecr","25kls3su9hf","25l785lkwsg","25pc9rsrdxg","25qrfhou3n8","25ui2z2e2oc","25vmilakygr","25xhoq1m7y","25xldysgnld","2669qw4qbnc","266puttz1px","267ruw8y7j0","26a87earhwk","26c1tzs7ffr","26c8w22ew7u","26cctqxskav","26i8y710fks","26icpm5g5qy","26m5h8kyqo","26mgo2ng2zf","26po9q6oi6k","26q3fdr70j9","26s3mczh7ri","26vvyttm3pv","26y10kiy7on","26zdj88fa4d","270brmzzcki","270grhqtll","274pjjjzzbg","276wssqo9j5","278g2598mgy","278g3lk7zik","278trr6l4ir","27eixtig5hr","27ffqitwo2i","27jp3t7gdcm","27mz1kadsh5","27n57kmfnrf","27neaxlsr00","27oulhz0xvy","27s7olhu0tl","27sz5si1dl9","27x9eo69ipj","27z2re2xtg6","28783z0q5ue","289yj9373ow","28d5tfcdui8","28h8x8jcz60","28lnx3afhlk","28lo8al7gvq","28m489ezyw8","28nr4yauj7u","28qjrw8baik","28qpkt6lf26","28s21n2o9kd","28uy0j6mh40","28w9um5sxn","28wckfqymzl","28wi2stfozl","28y6yvq0rgp","28yoc15l28b","290jctpx0cn","293qe4dzvdt","29bbnfnt6aa","29c3plpm756","29cubez39qd","29gk0x7zd42","29hdqh9irts","29j8ec4oj7k","29k1fzweft9","29kydvg51a5","29t5sfhtmrb","29u7m9tp9l2","29zmrmu6vj5","2a4pl98pr65","2a8208vc1fi","2a87vvf4x0p","2agwlhlw646","2aj1d8xd2el","2ajhajso79e","2akfkqoq3ug","2akyrw0wb93","2alf92ww10h","2ap5xli9dfv","2aug7wprn3n","2ayi9t8pdgg","2ayk83njjgi","2azjc1w0pk7","2b5wl56n4xc","2b61pp619kd","2bbm83xbiwf","2beo7kf7a5h","2bh8nmt0az6","2bj3ay4qt25","2bq146gq1oe","2bq8v6d1de","2bri63whjle","2brljwz7oo7","2bsivknf1is","2btdo3ajtzc","2bvjy0t8hga","2c01c9x206f","2cb6btlw2a2","2cf2hicsjhv","2clkk8jtfse","2cmgdc4lo37","2cvs3r11vb","2cwslhomvp3","2cxsn8wr2m3","2cyiepj3of","2d27j6wljhu","2d5g3z1xv35","2d83n29l5yi","2da3d1eej04","2da3vpmeaw0","2dclqccv0yn","2dcws8oh2e9","2do7iv60scc","2dsjhrxogma","2dsssjcbhos","2dtdnxk35kw","2dugduzgabb","2dwamm90mqp","2e0g8198x09","2e5iujljfl3","2e6k18zpq8k","2egnesu9fuz","2ehqdyojgaf","2ekb1kmcmi8","2el7y5kl1mm","2elgqrvhkzw","2emnx91w5gz","2enhpz1k9ox","2epn20g357y","2evf0kr6q7f","2exfhpu495k","2ey1nufl9wd","2eypj4g7x85","2f2ifb5f7m0","2f5sfiheed1","2fb7uyca64d","2fcibck22jv","2feedf7kfsk","2ffr9jdz4e7","2fgktab982o","2fid6gei13x","2fienp0nkko","2fkaqit2wpy","2fleq9ca6wb","2flqlv6r8tz","2fts1slky2m","2fv1v9xwkbd","2fv89cjc8y9","2fwcsha5j1f","2fx2o91qibt","2g2aj8zfppm","2g3ghhb93vq","2g746ob5a1z","2g87npcuvg9","2g9n7j3a3e0","2gc1iheoapj","2gmze728rxb","2gnfmgf2ryd","2kbwzrt1vt","2lbpp8csw7","2ml38uv2gk","2o3apmhq98","2prdrbxhh1","2zqgjxu16f","33lj0dribp","3c4h3g6yyd","3e6jue4cxe","3lj0c57rpu","3lsot2zgn2","3ogg7yay2c","3oiw0sxn40","3rg2i2jkim","3v5ynxqrhs","3yrne2ot9u","3zvld1j6vh","416ri35ko","41qp6e5kj2","47ag945o3v","49z4c7txay","4ds72pwotq","4ici18wof6","4j12nivx1z","4lwzy11eaj","4myijeng2k","4ne5uz5hr0","4pq569y3oe","4q8n2nahnh","4s9x9p58vl","4uch38e6xi","4w9kqg3isq","51p6w1q1u8","53w64b6d02","5bjptadnm3","5epu06vdl5","5g56tp7h6t","5jpaxq7gq3","5lewyxsfhc","5pdbq6drmy","5syr877mhn","61flfll941","63otsqwrp6","64lykg52np","65au5tcwvb","66fkcgd4gz","67odzk6fqt","68iuu4kr7k","69ds4h3v8p","6a9o01sx88","6at029dm3v","6caqcq2gkc","6cu9udohiy","6dmh3p9ffw","6n1u5ua02r","6ooxhdjlwr","6oq08bocz3","6r1lnlyy7x","6rw5208bm1","6s8oty4co9","6t14xvrn9y","6tnwvsn6ta","6uhgqlmxjw","6ws56j204","6x10duai8s","70bhbyxw01","7burs1f7nh","7cklgdnk7p","7gazkb6m0i","7kehv5fg4s","7nn2et2krj","81z6q8ytu0","82gw27x8ik","82qhcgrbo5","82sds7gjga","84l1n6io9n","85s1li2ick","86gqofkbkq","87tdjfl9n4","8g38beg5o3","8gcv8fk03v","8iulxjbkyh","8jcizmybsg","8lb0jri3rd","8nknlrnrfe","8t1kbw27ue","8u3oaeiacb","8v9sux9zsl","8wdnluwjjp","8wr18wi5p3","8xfq3a0m6u","8zjjzsysf","90qhjnm8o","9379xz04ut","95zz41hfen","96xjz7vq7e","98gghd2kc6","99encwv0ar","9a1yv91s7i","9e7q8hzw8m","9hgtvjo7na","9j7sctbq8q","9kz23fhdx9","9ms7qsgbqz","9nnovy7pjh","9r8akeqo7t","9rzrqyv3te","9vs3ove73a","9yrd26ct0v","a0bcem59ag","a1b2mcd67g","a86q2h67jm","acjbajjgmk","aft9zo51s5","ahfg6w781t","ahopyhc7ef","ai2xu31ghr","aj3gv6ff4o","ajdxj8sksn","akmkj3xukl","al17o5izo6","apfpq6090j","ashvrunwgi","aur39hqsuq","b0b4zx8cbt","b1pyljklp6","b39x7g5okx","b5d8srqm9r","b7023mh8ta","b77r2eak7t","b8afwksdy","baxd7xa1yt","bbzz14pa58","bc4ibvr6bx","behsrgcchm","bkc319y0ek","bkz0oo8hbz","bq1rzl2l5x","bunpqska67","bv9fpa4n20","bwq4x9r7x1","c4ydfyia2m","c5msqsioxo","c9qtwdoj0i","covm4wwx7h","cprsn8qk8o","cqnvi3gk8s","crpxlku2dm","cu0875uc1w","cxetmjnrgr","cygiufn9s9","d2dvs6j0b0","d78gka5heo","d91xxgo2fw","dcgub48n8x","dcxunisbf4","dds1kf8hgh","ddycfnhmcl","dea6gj27m","dil697rzym","djuhi2fvbo","dn9blbshci","drl3i6zsr8","dsnuhq3t9","dy8n3bbpmp","dzhznsuoc","e0ee9bbq8a","e6xr951u9x","e9lrxusbvr","ekdgre20dc","em0a5nv395","eobzjtuyp0","exssvqc9c4","f75lghk4bw","f7jzjd0u6a","f859tfmiqv","fcg7d226hp","feas5xm9bc","fg3bcdky94","fgvcfaxxw5","fhpmi7wh2k","fiu682fwbl","fj77nuk9e5","fms77c0hn7","fou2r3kaxv","fss3qc9eub","fts0zazclw","fv9uq7j062","fvvodczxdg","fx120l0ste","fyd9a3bjoz","g0a8qv1gc8","g61s69vm99","g6vbekb5b5","g9yllxg31l","ga96vctd4h","gdyyuh599y","gjf6zswpvg","gvjjtwqn3q","gwkame9nmw","gww1tc0u30","gydlml0zxh","gyipj8kcj7","gzh80xi7rl","h0s0woepw2","h2b1dusz81","h2dsaxm33x","h9jf1gncxq","h9ssbrcidz","hdk1cgfez0","hgh2ej7fqo","hhgpj1padh","hm7p9go6w8","hnf1ff4s4g","ho5xdb41mc","hofurimf0f","htxa9jo1rb","hz7a7abmev","i5p0g4gjtl","iawqddhxr4","icjthpn3du","iecxu5ok14","ii3p2qrzog","ij99qe3dqq","ijzwfsnr","in7gvhvusr","ivbl628bgd","iwohbv0jz9","iyvx117h7a","izdp8hceh0","izxc3233yj","j2rre6xsar","j6huxhjjqt","j8966yqwzm","jacahisqfh","jgrb8yje13","ji39zju8gz","jk5v673bz2","jm9gnt3a1q","jqlr94iudl","jrowivqa31","jsolt7s8wr","jsr7ryrbrj","jtnwtwpt26","k3mqizligk","k3rv7ra1cs","k64sb785gy","k80upfrcac","ka4v41n7sc","kga1i8xpvo","kha279t56d","khafnt9g4t","klqdw1l27z","kp2v68m7t8","krffbitie6","ktylcuzzvj","kvbzrhoi4b","kvy9isyklp","l123e95jev","l3awzvfytg","l5951fh9b7","l81w9qwu9q","lenmgj45gr","lfv4od7642","lk6dufyurj","ll28og0p5j","llc3240p8r","lo14rgy8mz","lssdx7rw2","lzzdp1ovzn","m1v6mlm6e4","ma8c2x0mo7","mhpx2q6pcs","mmhpt3iku4","mmm6tphi45","mn84w1f2hq","mu9qw7o385","n0xlc0q0js","n1pknnsy2s","n2lzeotufj","n44dld9jmf","n4831gow3j","n4f3ml0yb9","n4k7i4c9ef","n69c9ncfaw","n6c9omvniw","nctia0jp1r","nfoxyiolqj","nfuuf72c3j","njwqqmahym","nkaev0ebpd","nms1ourtu6","nnv063xyw8","no4fsy62ym","nsd771ltkx","ntoksgrscs","nwgjmkvf65","o04fbpuszv","o1i4h45gbs","o1pp6si7p2","o69j5jfxb9","o75rzk20gd","oaq3q1ylho","ogwev9j8it","okce1welwr","opanccnw2s","oq806984d9","orq7qux8w3","ovhmb12jql","ow0dcdr5ks","p08bb2e0rf","p0lsa87iwr","p539epjq5h","p9jna7tu0z","pa5zb4494g","pg6rrhw2ye","plzgwov5ia","pmhpvj6mcp","pngs2ijidj","pntbk0ms2k","pnu3xqs42x","pqprwdri0h","pt7oy0v56w","pumvk1frmt","pv7kv92ijs","px4jy4diip","pzzhf3ho00","q2ijmmynei","q3b80jq59z","q482u66m51","q5il1z8bme","q7aextlxey","q8efujju0y","qbqk01tstr","qdye0wuosu","qea9qr56x8","qjn2coo9db","qlm0k11jze","qlweia37o2","qmgghej930","qmvq7eot2i","qn7qfau0jf","qne97ohsnb","qyxmtldqu","r2crgzd7c9","r714frlhg","r77nt7g0ib","raejfpp6a","rb1a8w758c","rgua37le6h","rhvhy6k4wx","rinreqfi48","rj69rrfa6b","rlxc0lqkqo","rmwilrdxcg","rq64dit36j","rqaab8gzay","rqrtrwwd97","rw2m7xi7zd","rw5a4ufciy","rwpycs3uy5","rxhmwult9d","s0iu80b1qd","s6elnt2wqg","s8d8gtmro5","s9sxbku9m","s9v4r67495","s9vrzuts9o","sevi59t7s7","sio13xsjtm","sirqmvdmzw","slq5bkbp40","sm1coxml9f","soevdw2qbp","src8sn901w","su3hxn9kto","svhdg75uu9","t020kqzfg9","t5rdica3fn","t7ab1wax0z","t8jmd35g66","t95bo04qzu","taqdefr6eq","tihlm61scw","tj6dtmc68r","tl8p4u9urb","tmkyf43nzl","tmzgj7fbsa","tpl7eplcov","tr1i91tx8u","tuoe6p76s0","twcg4vban0","txrfk9xo5c","u7q3v7b56u","ubjmkszru7","ugtds6odv3","uhkxq67zbo","uk907yb3bk","uqa40te96p","uqjyou8dyu","uvsb2lt0s8","v2wf1i9u3e","vebktdxno9","vip9rv1t3l","vmqjy2veok","vstc5ou336","vzlvcpt8e9","w0ysvqmprs","w16hapdrgu","w2br68opix","w2sqe7mumh","w4yg58j028","w6ruqfixa0","w9b7oge5tp","wailc16ann","wbifk0vacg","wdhhabdiom","wedq4x1lw5","wej3d9uos2","weo5hkkaz9","wg4j718x5i","wnxnuphgk0","wqbovuqcwt","wtsikkf5z3","wurb3jqgbj","wuw8tvqff9","wuwh94xtib","wwwg89il6w","x0abcaoo8j","x5cyuyulkm","x6uprs7kky","x6xibyilu5","x8umkmq9zy","x9izqsv1sw","xadn8g4u0d","xjpovqsmfr","xkc5i9gpxt","xn5v385cjj","xqfd2c6igk","xs6c0ksaa9","xt3htn4o8b","xxhigu2tql","xznedj11e4","y05x8hvdd9","y0jir5wuro","y7cs967pma","yi7o9xf1rp","yijjlp2s86","yiwy05b3gb","yle8faw74r","yodop85gxa","yr4b83b5wf","ys9ovgruaz","yu77o01yx9","yvvdnhw2sk","z4u4utsdtu","zao857lfxv","zcgfk5zn0i","zgkiiy9dju","zhw6g5udv3","zk7d98nch6","znfzzesqk1","zs0whooz74","zut276xfk5"];

const SCOPE = new URL(self.registration.scope);
const abs = p => new URL(p, SCOPE).href;
const voicePath = k => `voice/${k}.mp3`;
const INDEX_URL = abs('index.html');

// Install: keep the game page, Tower Run, manifest and icons. The voice recordings are saved after activation (see cache-voice),
// so the app is usable offline straight away and a slow connection never blocks the update.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(SHELL.map(p => new Request(abs(p), { cache: 'reload' })));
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
    const keep = new Set(VOICE_KEYS.map(k => new URL(abs(voicePath(k))).pathname));
    const voice = await caches.open(VOICE_CACHE);
    for (const req of await voice.keys()) {
      if (!keep.has(new URL(req.url).pathname)) await voice.delete(req);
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

async function saveVoice() {
  const cache = await caches.open(VOICE_CACHE);
  const have = new Set((await cache.keys()).map(r => new URL(r.url).pathname));
  const todo = VOICE_KEYS.map(k => abs(voicePath(k))).filter(u => !have.has(new URL(u).pathname));
  const total = VOICE_KEYS.length;
  let done = total - todo.length;
  if (!todo.length) return post({ type: 'voice-progress', done, total, complete: true, fresh: false });
  await post({ type: 'voice-progress', done, total, complete: false });
  let next = 0;
  let failed = 0;
  let lastPost = 0;
  const worker = async () => {
    while (next < todo.length) {
      const url = todo[next++];
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        try {
          const res = await fetch(url);
          if (res.ok && res.status === 200) {
            await cache.put(url, res);
            ok = true;
          }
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
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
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
  if (rel.startsWith('voice/')) {
    event.respondWith(voiceResponse(req, url));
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
async function voiceResponse(req, url) {
  const key = url.origin + url.pathname;
  const cache = await caches.open(VOICE_CACHE);
  let res = await cache.match(key);
  if (!res) {
    try {
      const net = await fetch(key);
      if (!net.ok || net.status !== 200) return net;
      await cache.put(key, net.clone());
      res = net;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Offline' });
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
