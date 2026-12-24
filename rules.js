// Street Talk — pure rules kernel. No DOM, no Math.random, no Date inside the rules: only S and the kernel tools.
// Each chapter is a queue of conversation turns. A turn is answered by picking a choice (gap_fill, reply_pick)
// or by assembling shuffled chunks (chunk_build). Two misses on a turn reveal the answer; in Challenge mode each
// miss costs a heart and running out of hearts loses the chapter. Finishing the queue wins it.
//
// The rules only know language-neutral ids (chapter, scene, turn, option, chunk, mistake tag, photo). Every word
// lives in game/data/packs/<lang>.json and is resolved by the view.
(() => {
  // ---------------------------------------------------------------- scenarios (synced copy of game/data/scenarios.json)
  // @scenarios-begin — generated from game/data/scenarios.json so reset(seed) works headless. Keep in sync.
  let SCENARIOS = {"version":"1.0.0","chapters":[{"id":"ch1_hellos","order":1,"icon":"wave","sceneIds":["ch1_s1","ch1_s2","ch1_s3","ch1_s4"]},{"id":"ch2_ordering","order":2,"icon":"cup","sceneIds":["ch2_s1","ch2_s2","ch2_s3","ch2_s4"]},{"id":"ch3_prices","order":3,"icon":"coin","sceneIds":["ch3_s1","ch3_s2","ch3_s3","ch3_s4"]},{"id":"ch4_directions","order":4,"icon":"map","sceneIds":["ch4_s1","ch4_s2","ch4_s3","ch4_s4"]},{"id":"ch5_time","order":5,"icon":"clock","sceneIds":["ch5_s1","ch5_s2","ch5_s3","ch5_s4"]},{"id":"ch6_likes_pets","order":6,"icon":"paw","sceneIds":["ch6_s1","ch6_s2","ch6_s3","ch6_s4"]},{"id":"ch7_survival","order":7,"icon":"medkit","sceneIds":["ch7_s1","ch7_s2","ch7_s3","ch7_s4"]},{"id":"ch8_boss","order":8,"icon":"spark","sceneIds":["ch8_s1","ch8_s2","ch8_s3","ch8_s4"]},{"id":"ch9_hsk1_school_work","order":9,"icon":"desk","packLang":"zh-CN","sceneIds":["ch9_s1","ch9_s2","ch9_s3","ch9_s4"]},{"id":"ch10_hsk1_daily_talk","order":10,"icon":"wave","packLang":"zh-CN","sceneIds":["ch10_s1","ch10_s2","ch10_s3","ch10_s4"]}],"scenes":[{"id":"ch1_s1","chapterId":"ch1_hellos","settingIcon":"cafe","partnerRoleKey":"role.barista","turns":[{"id":"ch1_s1_t1","mode":"reply_pick","mistakeTag":"greeting_reply","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch1_s1_t2","mode":"gap_fill","mistakeTag":"xiexie","newPhotoIds":["coffee"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch1_s1_t3","mode":"chunk_build","mistakeTag":"bu_keqi","newPhotoIds":[],"chunkIds":["c1","c2","c3"]}]},{"id":"ch1_s2","chapterId":"ch1_hellos","settingIcon":"park","partnerRoleKey":"role.neighbor","turns":[{"id":"ch1_s2_t1","mode":"reply_pick","mistakeTag":"duibuqi","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch1_s2_t2","mode":"gap_fill","mistakeTag":"bu_tai_hao","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch1_s2_t3","mode":"chunk_build","mistakeTag":"mei_guanxi","newPhotoIds":["dog"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch1_s3","chapterId":"ch1_hellos","settingIcon":"desk","partnerRoleKey":"role.classmate","turns":[{"id":"ch1_s3_t1","mode":"gap_fill","mistakeTag":"jiao_name","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch1_s3_t2","mode":"reply_pick","mistakeTag":"nationality","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"}]},{"id":"ch1_s4","chapterId":"ch1_hellos","settingIcon":"stall","partnerRoleKey":"role.traveler","turns":[{"id":"ch1_s4_t1","mode":"chunk_build","mistakeTag":"nationality","newPhotoIds":[],"chunkIds":["c1","c2","c3"]},{"id":"ch1_s4_t2","mode":"reply_pick","mistakeTag":"bu_keqi","newPhotoIds":["water"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch1_s4_t3","mode":"chunk_build","mistakeTag":"goodbye","newPhotoIds":[],"chunkIds":["c1","c2","c3"]}]},{"id":"ch2_s1","chapterId":"ch2_ordering","settingIcon":"cup","partnerRoleKey":"role.cashier","turns":[{"id":"ch2_s1_t1","mode":"reply_pick","mistakeTag":"wo_yao","newPhotoIds":["milk_tea"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch2_s1_t2","mode":"gap_fill","mistakeTag":"naicha_lvcha","newPhotoIds":["cup","green_tea"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch2_s1_t3","mode":"chunk_build","mistakeTag":"bu_yao_bing","newPhotoIds":["ice"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch2_s2","chapterId":"ch2_ordering","settingIcon":"stall","partnerRoleKey":"role.vendor","turns":[{"id":"ch2_s2_t1","mode":"gap_fill","mistakeTag":"qing_gei_wo","newPhotoIds":["cup","soda"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch2_s2_t2","mode":"reply_pick","mistakeTag":"qishui_family","newPhotoIds":["soda","cup"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch2_s2_t3","mode":"chunk_build","mistakeTag":"liang_bei","newPhotoIds":["cup"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch2_s3","chapterId":"ch2_ordering","settingIcon":"stall","partnerRoleKey":"role.server","turns":[{"id":"ch2_s3_t1","mode":"reply_pick","mistakeTag":"mifan_wan","newPhotoIds":["bowl","rice"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch2_s3_t2","mode":"gap_fill","mistakeTag":"food_items","newPhotoIds":["noodles","dumplings"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch2_s3_t3","mode":"chunk_build","mistakeTag":"liang_bei","newPhotoIds":["cup","beer"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch2_s4","chapterId":"ch2_ordering","settingIcon":"park","partnerRoleKey":"role.vendor","turns":[{"id":"ch2_s4_t1","mode":"reply_pick","mistakeTag":"kele","newPhotoIds":["cola","cup"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch2_s4_t2","mode":"chunk_build","mistakeTag":"bingqilin_n","newPhotoIds":["ice_cream","chocolate"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch3_s1","chapterId":"ch3_prices","settingIcon":"stall","partnerRoleKey":"role.vendor","turns":[{"id":"ch3_s1_t1","mode":"reply_pick","mistakeTag":"duoshao_qian","newPhotoIds":["apple","money"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch3_s1_t2","mode":"gap_fill","mistakeTag":"liu_six","newPhotoIds":["coin"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch3_s1_t3","mode":"chunk_build","mistakeTag":"er_vs_liang","newPhotoIds":[],"chunkIds":["c1","c2","c3"]}]},{"id":"ch3_s2","chapterId":"ch3_prices","settingIcon":"cafe","partnerRoleKey":"role.barista","turns":[{"id":"ch3_s2_t1","mode":"reply_pick","mistakeTag":"er_vs_liang","newPhotoIds":["cup","coffee","coin"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch3_s2_t2","mode":"gap_fill","mistakeTag":"payment","newPhotoIds":["money","credit_card"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch3_s3","chapterId":"ch3_prices","settingIcon":"stall","partnerRoleKey":"role.vendor","turns":[{"id":"ch3_s3_t1","mode":"gap_fill","mistakeTag":"tai_gui_le","newPhotoIds":["coin"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch3_s3_t2","mode":"reply_pick","mistakeTag":"big_numbers","newPhotoIds":["coin"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch3_s3_t3","mode":"chunk_build","mistakeTag":"si_vs_shi","newPhotoIds":["coin"],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch3_s4","chapterId":"ch3_prices","settingIcon":"stall","partnerRoleKey":"role.server","turns":[{"id":"ch3_s4_t1","mode":"reply_pick","mistakeTag":"maidan","newPhotoIds":["receipt"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch3_s4_t2","mode":"gap_fill","mistakeTag":"ling_zero","newPhotoIds":["coin"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch3_s4_t3","mode":"chunk_build","mistakeTag":"payment","newPhotoIds":["phone"],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch4_s1","chapterId":"ch4_directions","settingIcon":"taxi","partnerRoleKey":"role.driver","turns":[{"id":"ch4_s1_t1","mode":"reply_pick","mistakeTag":"wo_yao_qu","newPhotoIds":["airport"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch4_s1_t2","mode":"gap_fill","mistakeTag":"transport_nouns","newPhotoIds":["airplane"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch4_s1_t3","mode":"chunk_build","mistakeTag":"shifu_thanks","newPhotoIds":["airport"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch4_s2","chapterId":"ch4_directions","settingIcon":"map","partnerRoleKey":"role.staff","turns":[{"id":"ch4_s2_t1","mode":"reply_pick","mistakeTag":"zai_nali","newPhotoIds":["subway"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch4_s2_t2","mode":"gap_fill","mistakeTag":"left_right","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch4_s3","chapterId":"ch4_directions","settingIcon":"taxi","partnerRoleKey":"role.attendant","turns":[{"id":"ch4_s3_t1","mode":"gap_fill","mistakeTag":"transport_nouns","newPhotoIds":["motorcycle","gasoline"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch4_s3_t2","mode":"reply_pick","mistakeTag":"zai_nali","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch4_s3_t3","mode":"chunk_build","mistakeTag":"left_right","newPhotoIds":[],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch4_s4","chapterId":"ch4_directions","settingIcon":"map","partnerRoleKey":"role.friend","turns":[{"id":"ch4_s4_t1","mode":"reply_pick","mistakeTag":"ditie","newPhotoIds":["subway","taxi"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch4_s4_t2","mode":"chunk_build","mistakeTag":"wo_yao_qu","newPhotoIds":["hotel"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch5_s1","chapterId":"ch5_time","settingIcon":"cafe","partnerRoleKey":"role.barista","turns":[{"id":"ch5_s1_t1","mode":"reply_pick","mistakeTag":"zaoshang_hao","newPhotoIds":["sun"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch5_s1_t2","mode":"gap_fill","mistakeTag":"ji_dian","newPhotoIds":["clock"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch5_s1_t3","mode":"chunk_build","mistakeTag":"jintian_mingtian","newPhotoIds":["clock","laptop"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch5_s2","chapterId":"ch5_time","settingIcon":"desk","partnerRoleKey":"role.friend","turns":[{"id":"ch5_s2_t1","mode":"reply_pick","mistakeTag":"jintian_mingtian","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch5_s2_t2","mode":"gap_fill","mistakeTag":"liu_six","newPhotoIds":["clock","moon"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch5_s2_t3","mode":"chunk_build","mistakeTag":"plans","newPhotoIds":["restaurant"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch5_s3","chapterId":"ch5_time","settingIcon":"hotel","partnerRoleKey":"role.clerk","turns":[{"id":"ch5_s3_t1","mode":"gap_fill","mistakeTag":"liu_six","newPhotoIds":["sun","clock"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch5_s3_t2","mode":"reply_pick","mistakeTag":"goodbye","newPhotoIds":["sun","clock"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"}]},{"id":"ch5_s4","chapterId":"ch5_time","settingIcon":"park","partnerRoleKey":"role.neighbor","turns":[{"id":"ch5_s4_t1","mode":"reply_pick","mistakeTag":"time_order","newPhotoIds":["clock"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch5_s4_t2","mode":"chunk_build","mistakeTag":"time_order","newPhotoIds":["clock","bed","moon"],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch6_s1","chapterId":"ch6_likes_pets","settingIcon":"cafe","partnerRoleKey":"role.owner","turns":[{"id":"ch6_s1_t1","mode":"reply_pick","mistakeTag":"hen_xihuan","newPhotoIds":["cat"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch6_s1_t2","mode":"gap_fill","mistakeTag":"zhe_na_zhi","newPhotoIds":["cat"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch6_s1_t3","mode":"chunk_build","mistakeTag":"hen_keai_vs_henduo","newPhotoIds":["cat"],"chunkIds":["c1","c2","c3","c4","c5"]}]},{"id":"ch6_s2","chapterId":"ch6_likes_pets","settingIcon":"park","partnerRoleKey":"role.neighbor","turns":[{"id":"ch6_s2_t1","mode":"gap_fill","mistakeTag":"hen_keai_vs_henduo","newPhotoIds":["dog"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch6_s2_t2","mode":"reply_pick","mistakeTag":"xihuan_no_shi","newPhotoIds":["dog","cat"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch6_s2_t3","mode":"chunk_build","mistakeTag":"xihuan_shenme","newPhotoIds":[],"chunkIds":["c1","c2","c3"]}]},{"id":"ch6_s3","chapterId":"ch6_likes_pets","settingIcon":"desk","partnerRoleKey":"role.classmate","turns":[{"id":"ch6_s3_t1","mode":"reply_pick","mistakeTag":"family","newPhotoIds":["mom","girl","dad"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch6_s3_t2","mode":"chunk_build","mistakeTag":"family","newPhotoIds":["grandpa","grandma","cat"],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch6_s4","chapterId":"ch6_likes_pets","settingIcon":"desk","partnerRoleKey":"role.coworker","turns":[{"id":"ch6_s4_t1","mode":"gap_fill","mistakeTag":"xihuan_no_shi","newPhotoIds":["stock_chart"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch6_s4_t2","mode":"chunk_build","mistakeTag":"rinei_jiaoyi","newPhotoIds":["stock_exchange"],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch7_s1","chapterId":"ch7_survival","settingIcon":"hotel","partnerRoleKey":"role.clerk","turns":[{"id":"ch7_s1_t1","mode":"reply_pick","mistakeTag":"hotel_checkin","newPhotoIds":["passport"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch7_s1_t2","mode":"gap_fill","mistakeTag":"wifi","newPhotoIds":["key"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch7_s1_t3","mode":"chunk_build","mistakeTag":"shuo_man","newPhotoIds":[],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch7_s2","chapterId":"ch7_survival","settingIcon":"medkit","partnerRoleKey":"role.pharmacist","turns":[{"id":"ch7_s2_t1","mode":"reply_pick","mistakeTag":"shengbing","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch7_s2_t2","mode":"gap_fill","mistakeTag":"feichang_bu_shufu","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch7_s2_t3","mode":"chunk_build","mistakeTag":"ting_bu_dong","newPhotoIds":[],"chunkIds":["c1","c2","c3","c4","c5"]}]},{"id":"ch7_s3","chapterId":"ch7_survival","settingIcon":"medkit","partnerRoleKey":"role.doctor","turns":[{"id":"ch7_s3_t1","mode":"reply_pick","mistakeTag":"zai_shuo","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch7_s3_t2","mode":"gap_fill","mistakeTag":"bu_shufu","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch7_s4","chapterId":"ch7_survival","settingIcon":"map","partnerRoleKey":"role.passerby","turns":[{"id":"ch7_s4_t1","mode":"chunk_build","mistakeTag":"shuo_man","newPhotoIds":["hospital","road"],"chunkIds":["c1","c2","c3","c4"]},{"id":"ch7_s4_t2","mode":"reply_pick","mistakeTag":"ting_bu_dong","newPhotoIds":["hospital"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"}]},{"id":"ch8_s1","chapterId":"ch8_boss","settingIcon":"stall","partnerRoleKey":"role.vendor","turns":[{"id":"ch8_s1_t1","mode":"reply_pick","mistakeTag":"greeting_reply","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s1_t2","mode":"gap_fill","mistakeTag":"qishui_family","newPhotoIds":["cup"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch8_s1_t3","mode":"reply_pick","mistakeTag":"duoshao_qian","newPhotoIds":["money"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s1_t4","mode":"chunk_build","mistakeTag":"bai_vs_bei","newPhotoIds":["coin"],"chunkIds":["c1","c2","c3"]}]},{"id":"ch8_s2","chapterId":"ch8_boss","settingIcon":"cafe","partnerRoleKey":"role.friend","turns":[{"id":"ch8_s2_t1","mode":"reply_pick","mistakeTag":"wo_yao","newPhotoIds":["sun","cup","coffee"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s2_t2","mode":"gap_fill","mistakeTag":"hen_keai_vs_henduo","newPhotoIds":["cat"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch8_s2_t3","mode":"reply_pick","mistakeTag":"hen_xihuan","newPhotoIds":["cat"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s2_t4","mode":"chunk_build","mistakeTag":"bingqilin_n","newPhotoIds":["cola","chocolate","ice_cream"],"chunkIds":["c1","c2","c3","c4"]}]},{"id":"ch8_s3","chapterId":"ch8_boss","settingIcon":"taxi","partnerRoleKey":"role.driver","turns":[{"id":"ch8_s3_t1","mode":"reply_pick","mistakeTag":"wo_yao_qu","newPhotoIds":["airport"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s3_t2","mode":"reply_pick","mistakeTag":"shuo_man","newPhotoIds":["airport","clock","coin"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s3_t3","mode":"gap_fill","mistakeTag":"bai_vs_bei","newPhotoIds":["coin"],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch8_s3_t4","mode":"chunk_build","mistakeTag":"feichang_bu_shufu","newPhotoIds":["hospital"],"chunkIds":["c1","c2","c3","c4","c5"]}]},{"id":"ch8_s4","chapterId":"ch8_boss","settingIcon":"hotel","partnerRoleKey":"role.bartender","turns":[{"id":"ch8_s4_t1","mode":"gap_fill","mistakeTag":"nationality","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch8_s4_t2","mode":"reply_pick","mistakeTag":"liang_bei","newPhotoIds":["beer","cup"],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s4_t3","mode":"reply_pick","mistakeTag":"bu_keqi","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c","opt_d"],"correctOptionId":"opt_a"},{"id":"ch8_s4_t4","mode":"chunk_build","mistakeTag":"goodbye","newPhotoIds":[],"chunkIds":["c1","c2","c3"]}]},{"id":"ch9_s1","chapterId":"ch9_hsk1_school_work","settingIcon":"desk","partnerRoleKey":"role.classmate","turns":[{"id":"ch9_s1_t1","mode":"gap_fill","mistakeTag":"hsk1_shangxue","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch9_s1_t2","mode":"reply_pick","mistakeTag":"hsk1_xiaoxue","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch9_s1_t3","mode":"reply_pick","mistakeTag":"hsk1_zhongxue","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch9_s2","chapterId":"ch9_hsk1_school_work","settingIcon":"desk","partnerRoleKey":"role.classmate","turns":[{"id":"ch9_s2_t1","mode":"chunk_build","mistakeTag":"hsk1_hanyu","newPhotoIds":[],"chunkIds":["c1","c2","c3"]},{"id":"ch9_s2_t2","mode":"reply_pick","mistakeTag":"hsk1_zhongwen","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch9_s2_t3","mode":"reply_pick","mistakeTag":"hsk1_zi","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch9_s3","chapterId":"ch9_hsk1_school_work","settingIcon":"desk","partnerRoleKey":"role.classmate","turns":[{"id":"ch9_s3_t1","mode":"reply_pick","mistakeTag":"hsk1_shangke","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch9_s3_t2","mode":"reply_pick","mistakeTag":"hsk1_ke_class","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch9_s3_t3","mode":"reply_pick","mistakeTag":"hsk1_xiake","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch9_s4","chapterId":"ch9_hsk1_school_work","settingIcon":"desk","partnerRoleKey":"role.coworker","turns":[{"id":"ch9_s4_t1","mode":"reply_pick","mistakeTag":"hsk1_shangban","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch9_s4_t2","mode":"reply_pick","mistakeTag":"hsk1_xiaban","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch9_s4_t3","mode":"reply_pick","mistakeTag":"hsk1_che","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch10_s1","chapterId":"ch10_hsk1_daily_talk","settingIcon":"desk","partnerRoleKey":"role.friend","turns":[{"id":"ch10_s1_t1","mode":"reply_pick","mistakeTag":"hsk1_zenmeyang","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch10_s1_t2","mode":"gap_fill","mistakeTag":"hsk1_tianqi","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch10_s1_t3","mode":"reply_pick","mistakeTag":"hsk1_ge_song","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch10_s2","chapterId":"ch10_hsk1_daily_talk","settingIcon":"park","partnerRoleKey":"role.neighbor","turns":[{"id":"ch10_s2_t1","mode":"reply_pick","mistakeTag":"hsk1_shei","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch10_s2_t2","mode":"reply_pick","mistakeTag":"hsk1_jiao","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch10_s2_t3","mode":"reply_pick","mistakeTag":"hsk1_dian","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch10_s3","chapterId":"ch10_hsk1_daily_talk","settingIcon":"stall","partnerRoleKey":"role.server","turns":[{"id":"ch10_s3_t1","mode":"chunk_build","mistakeTag":"hsk1_miantiaor","newPhotoIds":[],"chunkIds":["c1","c2","c3"]},{"id":"ch10_s3_t2","mode":"reply_pick","mistakeTag":"hsk1_dongxi","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch10_s3_t3","mode":"reply_pick","mistakeTag":"hsk1_meishi","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]},{"id":"ch10_s4","chapterId":"ch10_hsk1_daily_talk","settingIcon":"medkit","partnerRoleKey":"role.friend","turns":[{"id":"ch10_s4_t1","mode":"reply_pick","mistakeTag":"hsk1_shi_matter","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch10_s4_t2","mode":"reply_pick","mistakeTag":"hsk1_bing_illness","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"},{"id":"ch10_s4_t3","mode":"reply_pick","mistakeTag":"hsk1_guo","newPhotoIds":[],"optionIds":["opt_a","opt_b","opt_c"],"correctOptionId":"opt_a"}]}]};
  // @scenarios-end

  // ---------------------------------------------------------------- tuning
  const MODES = ['gap_fill', 'reply_pick', 'chunk_build'];
  const MAX_HEARTS = 5;
  const MAX_ATTEMPTS = 2;        // misses on one turn before the answer is revealed
  const MAX_UNDO = 4;            // undo presses per turn (keeps random play finite)
  const BOSS_ID = 'ch8_boss';
  const BOSS_SCENES = 3;         // boss conversations per run
  const BOSS_REVIEW = 2;         // weak-spot review turns lifted from chapters 1-7
  const DEFAULT_CHAPTER = 'ch1_hellos';

  let IDX = null;
  function index() {
    const chapters = {}, scenes = {}, turns = {};
    for (const ch of SCENARIOS.chapters) chapters[ch.id] = ch;
    for (const sc of SCENARIOS.scenes) {
      scenes[sc.id] = sc;
      sc.turns.forEach((t, i) => { turns[t.id] = { turn: t, sceneId: sc.id, chapterId: sc.chapterId, indexInScene: i, sceneLength: sc.turns.length }; });
    }
    const ordered = SCENARIOS.chapters.slice().sort((a, b) => a.order - b.order);
    IDX = { chapters, scenes, turns, ordered };
  }
  function setScenarios(data) {
    if (!data || !Array.isArray(data.chapters) || !Array.isArray(data.scenes)) throw new Error('setScenarios: expected { chapters, scenes }');
    for (const sc of data.scenes) for (const t of sc.turns) {
      if (!MODES.includes(t.mode)) throw new Error(`setScenarios: bad mode ${t.mode} on ${t.id}`);
    }
    SCENARIOS = data;
    index();
  }
  if (SCENARIOS) index();

  // ---------------------------------------------------------------- helpers
  function shuffle(arr, t) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(t.rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  const sameOrder = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const isBoss = (id) => id === BOSS_ID;

  function chapterTurnRefs(chapterId) {
    const ch = IDX.chapters[chapterId];
    return ch.sceneIds.flatMap((sid) => IDX.scenes[sid].turns.map((t) => ({ sceneId: sid, turnId: t.id, review: false })));
  }

  // The boss run picks the conversations that hold the player's heaviest weak spots, then prepends a short review
  // of weighted tags from chapters 1-7 that those conversations do not already cover.
  function bossQueue(S, t) {
    const w = S.mistakeWeights || {};
    const boss = IDX.chapters[BOSS_ID];
    const scored = boss.sceneIds.map((sid, i) => {
      const tags = IDX.scenes[sid].turns.map((x) => x.mistakeTag);
      const weight = tags.reduce((sum, tag) => sum + Math.max(0, Number(w[tag]) || 0), 0);
      return { sid, weight, jitter: t.rand(), i };
    });
    scored.sort((a, b) => b.weight - a.weight || a.jitter - b.jitter || a.i - b.i);
    const picked = scored.slice(0, BOSS_SCENES);
    const covered = new Set(picked.flatMap((p) => IDX.scenes[p.sid].turns.map((x) => x.mistakeTag)));
    const reviewTags = Object.keys(w)
      .filter((tag) => (Number(w[tag]) || 0) > 0 && !covered.has(tag))
      .sort((a, b) => (Number(w[b]) || 0) - (Number(w[a]) || 0) || (a < b ? -1 : 1));
    const review = [];
    for (const tag of reviewTags) {
      if (review.length >= BOSS_REVIEW) break;
      const hit = IDX.ordered.filter((c) => !isBoss(c.id)).flatMap((c) => chapterTurnRefs(c.id)).find((r) => IDX.turns[r.turnId].turn.mistakeTag === tag);
      if (hit) review.push({ ...hit, review: true });
    }
    const scenes = picked.flatMap((p) => IDX.scenes[p.sid].turns.map((x) => ({ sceneId: p.sid, turnId: x.id, review: false })));
    return [...review, ...scenes];
  }

  function buildQueue(S, t) {
    if (isBoss(S.chapterId)) return bossQueue(S, t);
    let q = chapterTurnRefs(S.chapterId);
    if (S.modeFilter && S.modeFilter !== 'all' && MODES.includes(S.modeFilter)) {
      const only = q.filter((r) => IDX.turns[r.turnId].turn.mode === S.modeFilter);
      if (only.length) q = only;
    }
    return q;
  }

  function enterTurn(S, t) {
    const ref = S.queue[S.turnIndex];
    const info = IDX.turns[ref.turnId];
    const turn = info.turn;
    const fresh = (turn.newPhotoIds || []).filter((p) => !S.seenPhotoIds.includes(p));
    S.seenPhotoIds.push(...fresh);
    const cur = {
      sceneId: ref.sceneId, turnId: turn.id, mode: turn.mode, mistakeTag: turn.mistakeTag, review: !!ref.review,
      indexInScene: info.indexInScene, sceneLength: info.sceneLength,
      sceneStart: S.turnIndex === 0 || S.queue[S.turnIndex - 1].sceneId !== ref.sceneId,
      newPhotoIds: fresh, options: [], bank: [], placed: [], placedBank: [], expectedChunks: [],
      transcript: S.transcript.filter((x) => x.sceneId === ref.sceneId && x.queueIndex >= S.turnIndex - info.indexInScene),
    };
    if (turn.mode === 'chunk_build') {
      const order = turn.chunkIds.slice();
      shuffle(order, t);
      if (order.length >= 2 && sameOrder(order, turn.chunkIds)) order.push(order.shift());
      cur.expectedChunks = turn.chunkIds.slice();
      cur.bank = order.map((chunkId, i) => ({ actionId: `tile-${i}`, bankIndex: i, chunkId, used: false }));
    } else {
      const order = shuffle(turn.optionIds.slice(), t);
      cur.options = order.map((optionId, i) => ({ actionId: `choice-${i}`, optionId, correct: optionId === turn.correctOptionId, eliminated: false }));
    }
    S.current = cur;
    S.subphase = 'prompt';
    S.attemptsOnTurn = 0;
    S.hintUsed = false;
    S.undoCount = 0;
  }

  function plan(S, t, cfg = {}) {
    const chapterId = cfg.chapterId && IDX.chapters[cfg.chapterId] ? cfg.chapterId : DEFAULT_CHAPTER;
    const relaxed = !!cfg.relaxed;
    const weights = {};
    for (const [k, v] of Object.entries(cfg.mistakeWeights || {})) { const n = Number(v); if (Number.isFinite(n) && n > 0) weights[k] = n; }
    Object.assign(S, {
      chapterId, relaxed, mistakeWeights: weights,
      modeFilter: MODES.includes(cfg.modeFilter) ? cfg.modeFilter : 'all',
      hearts: MAX_HEARTS, maxHearts: MAX_HEARTS, score: 0, streak: 0, bestStreak: 0,
      turnIndex: 0, totalTurns: 0, completedTurns: 0, firstTryCount: 0, misses: 0, hintsUsed: 0, skips: 0,
      subphase: 'prompt', attemptsOnTurn: 0, hintUsed: false, undoCount: 0,
      current: null, lastOutcome: null, mistakeCounts: {}, seenPhotoIds: [], transcript: [],
      finished: false, reward: 0, events: [], queue: [],
    });
    S.queue = buildQueue(S, t);
    S.totalTurns = S.queue.length;
    enterTurn(S, t);
  }

  // ---------------------------------------------------------------- outcomes
  function commit(S, correct, revealed) {
    const cur = S.current;
    const first = correct && S.attemptsOnTurn === 0;
    S.completedTurns += 1;
    S.subphase = 'feedback';
    S.transcript.push({ queueIndex: S.turnIndex, sceneId: cur.sceneId, turnId: cur.turnId, completed: true, missed: !first, revealed });
    cur.transcript = S.transcript.filter((x) => x.sceneId === cur.sceneId && x.queueIndex >= S.turnIndex - cur.indexInScene);
    if (correct) {
      if (first) { S.firstTryCount += 1; S.streak += 1; S.bestStreak = Math.max(S.bestStreak, S.streak); } else S.streak = 0;
      let points = first ? 10 + 2 * Math.min(S.streak, 5) : 4;
      if (S.hintUsed) points = Math.ceil(points / 2);
      S.score += points;
      S.reward += first ? 1 : 0.4;
      S.events.push({ kind: 'correct', turnId: cur.turnId, first, points });
    } else {
      S.events.push({ kind: 'reveal', turnId: cur.turnId });
    }
    if (correct && cur.mode === 'chunk_build') {
      cur.placed = cur.expectedChunks.slice();
    }
    if (revealed && cur.mode === 'chunk_build') {
      cur.placed = cur.expectedChunks.slice();
      cur.bank.forEach((b) => { b.used = true; });
    }
  }

  function miss(S, extra, revealNow = false) {
    const cur = S.current;
    S.attemptsOnTurn += 1;
    S.misses += 1;
    S.streak = 0;
    S.mistakeCounts[cur.mistakeTag] = (S.mistakeCounts[cur.mistakeTag] || 0) + 1;
    if (!S.relaxed) S.hearts = Math.max(0, S.hearts - 1);
    S.reward -= 0.5;
    S.lastOutcome = { correct: false, revealed: false, turnId: cur.turnId, mistakeTag: cur.mistakeTag, ...extra };
    S.events.push({ kind: 'miss', turnId: cur.turnId, ...extra });
    if (!S.relaxed && S.hearts <= 0) return; // chapter lost; no reveal
    if (revealNow || S.attemptsOnTurn >= MAX_ATTEMPTS) {
      commit(S, false, true);
      S.lastOutcome = { ...S.lastOutcome, revealed: true };
    }
  }

  function hit(S, extra) {
    const cur = S.current;
    const first = S.attemptsOnTurn === 0;
    commit(S, true, false);
    S.lastOutcome = { correct: true, revealed: false, firstTry: first, turnId: cur.turnId, mistakeTag: cur.mistakeTag, ...extra };
  }

  const placedPrefixOk = (cur) => cur.placed.every((c, i) => c === cur.expectedChunks[i]);

  // ---------------------------------------------------------------- rules definition
  const R = {
    init(seed, t) {
      const S = {};
      plan(S, t, { chapterId: DEFAULT_CHAPTER, relaxed: false });
      S.events = [];
      return S;
    },
    actions(S) {
      const out = [];
      const cur = S.current;
      if (!cur) return out;
      if (S.subphase === 'feedback') {
        // Saying nothing lets the conversation move on: next is the idle action during feedback.
        out.push({ id: 'next', type: 'next', idle: true, input: { kind: 'key', key: 'Enter' } });
        return out;
      }
      if (cur.mode === 'chunk_build') {
        cur.bank.forEach((b) => { if (!b.used) out.push({ id: b.actionId, type: 'tile', bankIndex: b.bankIndex, input: { kind: 'key', key: String(b.bankIndex + 1) } }); });
        if (cur.placed.length > 0 && S.undoCount < MAX_UNDO) out.push({ id: 'undo', type: 'undo', input: { kind: 'key', key: 'Backspace' } });
        if (cur.placed.length === cur.expectedChunks.length) out.push({ id: 'submit', type: 'submit', input: { kind: 'key', key: 'Enter' } });
        if (!S.hintUsed) out.push({ id: 'hint', type: 'hint', input: { kind: 'key', key: 'KeyH' } });
      } else {
        cur.options.forEach((o, i) => { if (!o.eliminated) out.push({ id: o.actionId, type: 'choice', index: i, input: { kind: 'key', key: String(i + 1) } }); });
        if (!S.hintUsed && cur.options.filter((o) => !o.eliminated && !o.correct).length > 1) out.push({ id: 'hint', type: 'hint', input: { kind: 'key', key: 'KeyH' } });
      }
      // "Show me": staying silent. The partner gives the answer; it counts as a miss (and a heart in Challenge).
      out.push({ id: 'skip', type: 'skip', idle: true, input: { kind: 'key', key: 'KeyS' } });
      return out;
    },
    apply(S, act, t) {
      S.events = []; S.reward = 0;
      if (R.status(S) !== 'playing') return;
      const cur = S.current;
      const id = act.id;
      if (id === 'skip') {
        S.skips += 1;
        miss(S, { skipped: true }, true);
      } else if (id === 'next') {
        S.turnIndex += 1;
        S.lastOutcome = null;
        if (S.turnIndex >= S.queue.length) {
          S.finished = true;
          S.subphase = 'done';
          S.events.push({ kind: 'complete' });
        } else {
          enterTurn(S, t);
          S.events.push({ kind: 'turn', turnId: S.current.turnId });
        }
      } else if (id === 'hint') {
        S.hintUsed = true; S.hintsUsed += 1;
        if (cur.mode === 'chunk_build') {
          // Keep the correct prefix, return the rest, then place the next correct chunk.
          let keep = 0;
          while (keep < cur.placed.length && cur.placed[keep] === cur.expectedChunks[keep]) keep += 1;
          while (cur.placed.length > keep) { cur.placed.pop(); const bi = cur.placedBank.pop(); cur.bank[bi].used = false; }
          const want = cur.expectedChunks[cur.placed.length];
          const tile = cur.bank.find((b) => !b.used && b.chunkId === want);
          if (tile) { tile.used = true; cur.placed.push(tile.chunkId); cur.placedBank.push(tile.bankIndex); }
          S.events.push({ kind: 'hint', turnId: cur.turnId, chunkId: want });
        } else {
          const wrong = cur.options.filter((o) => !o.eliminated && !o.correct);
          const drop = wrong[Math.floor(t.rand() * wrong.length)];
          if (drop) drop.eliminated = true;
          S.events.push({ kind: 'hint', turnId: cur.turnId, optionId: drop && drop.optionId });
        }
      } else if (id.startsWith('choice-')) {
        const opt = cur.options.find((o) => o.actionId === id);
        if (opt.correct) hit(S, { chosenOptionId: opt.optionId });
        else { opt.eliminated = true; miss(S, { chosenOptionId: opt.optionId }); }
      } else if (id.startsWith('tile-')) {
        const tile = cur.bank.find((b) => b.actionId === id);
        tile.used = true;
        cur.placed.push(tile.chunkId);
        cur.placedBank.push(tile.bankIndex);
        S.events.push({ kind: 'tile', chunkId: tile.chunkId });
      } else if (id === 'undo') {
        S.undoCount += 1;
        cur.placed.pop();
        const bi = cur.placedBank.pop();
        cur.bank[bi].used = false;
        S.events.push({ kind: 'undo' });
      } else if (id === 'submit') {
        if (sameOrder(cur.placed, cur.expectedChunks)) hit(S, { placed: cur.placed.slice() });
        else {
          const placed = cur.placed.slice();
          miss(S, { placed });
          if (S.subphase === 'prompt') { cur.placed = []; cur.placedBank = []; cur.bank.forEach((b) => { b.used = false; }); }
        }
      }
      const st = R.status(S);
      if (st === 'won') S.reward += 3;
      if (st === 'lost') S.reward -= 3;
    },
    status(S) {
      if (!S.relaxed && S.hearts <= 0) return 'lost';
      if (S.finished) return 'won';
      return 'playing';
    },
    progress(S) {
      if (S.finished) return 1;
      const cur = S.current;
      let part = 0;
      if (S.subphase === 'feedback') part = 0.6;
      else if (cur && cur.mode === 'chunk_build' && cur.expectedChunks.length) {
        let ok = 0;
        while (ok < cur.placed.length && cur.placed[ok] === cur.expectedChunks[ok]) ok += 1;
        part = 0.4 * (ok / cur.expectedChunks.length);
      }
      return Math.min(1, (S.turnIndex + part) / Math.max(1, S.totalTurns));
    },
    // Beats follow the chapter: first conversations, the middle stretch, and the closing conversations.
    phase(S) {
      const f = S.turnIndex / Math.max(1, S.totalTurns);
      return f < 1 / 3 ? 'opening' : f < 2 / 3 ? 'middle' : 'closing';
    },
    // G1 = gap fill, P1 = reply pick, C1 = chunk order, C2 = undo only when the placed prefix is wrong,
    // S1 = answer instead of staying silent (skip gives the turn away).
    tags(S, act) {
      const cur = S.current;
      if (!cur || S.subphase !== 'prompt') return [];
      const id = act.id;
      if (id.startsWith('choice-')) {
        const opt = cur.options.find((o) => o.actionId === id);
        const rule = cur.mode === 'gap_fill' ? 'G1' : 'P1';
        return [`${rule}:${opt && opt.correct ? 'follow' : 'violate'}`];
      }
      if (id.startsWith('tile-')) {
        const tile = cur.bank.find((b) => b.actionId === id);
        const good = placedPrefixOk(cur) && tile && tile.chunkId === cur.expectedChunks[cur.placed.length];
        return [`C1:${good ? 'follow' : 'violate'}`];
      }
      if (id === 'submit') return [`C1:${sameOrder(cur.placed, cur.expectedChunks) ? 'follow' : 'violate'}`];
      if (id === 'undo') return [`C2:${placedPrefixOk(cur) ? 'violate' : 'follow'}`];
      if (id === 'skip') return ['S1:violate'];
      return [];
    },
    env: {
      observe(S) {
        const cur = S.current;
        const prompt = cur && S.subphase === 'prompt';
        const correct = cur && cur.options.find((o) => o.correct);
        return {
          chapter: S.chapterId, mode: cur ? cur.mode : 'none', subphase: S.subphase,
          hearts: S.hearts, maxHearts: S.maxHearts, relaxed: S.relaxed,
          turnIndex: S.turnIndex, totalTurns: S.totalTurns, completedTurns: S.completedTurns,
          attempts: S.attemptsOnTurn, hintUsed: S.hintUsed, streak: S.streak, score: S.score,
          // What a fluent listener perceives: the reply that fits (choice turns) or the natural word order (chunk turns).
          turn: cur ? cur.turnId : '',
          target: prompt && correct ? correct.optionId : '',
          options: prompt ? cur.options.map((o) => ({ id: o.actionId, optionId: o.optionId, out: o.eliminated })) : [],
          targetChunks: prompt && cur.mode === 'chunk_build' ? cur.expectedChunks.slice() : [],
          placed: prompt ? cur.placed.slice() : [],
          bank: prompt ? cur.bank.map((b) => ({ id: b.actionId, chunkId: b.chunkId, used: b.used })) : [],
        };
      },
      reward(S) { return S.reward; },
      task({ difficulty }, rand) {
        const pools = [['ch1_hellos'], ['ch2_ordering', 'ch3_prices'], ['ch4_directions', 'ch5_time', 'ch6_likes_pets', 'ch7_survival'], [BOSS_ID]];
        const pool = pools[Math.max(0, Math.min(3, difficulty | 0))];
        return { difficulty, chapterId: pool[Math.floor(rand() * pool.length)] };
      },
      setup(S, task) {
        const spec = task && task.spec ? task.spec : {};
        const chapterId = spec.chapterId && IDX.chapters[spec.chapterId] ? spec.chapterId : DEFAULT_CHAPTER;
        plan(S, makeTools(S), { chapterId, relaxed: false });
        S.events = [];
      },
      verify(S) {
        const outcome = R.status(S);
        if (outcome === 'playing') return null;
        return {
          success: outcome === 'won', outcome, score: S.score,
          metrics: { completedTurns: S.completedTurns, totalTurns: S.totalTurns, firstTry: S.firstTryCount, misses: S.misses, hearts: S.hearts, bestStreak: S.bestStreak },
        };
      },
      counterfactual(S) {
        // Future shuffles of options and chunk banks are unknown at the table: vary the draws only.
        return [{ ...S, _rng: (S._rng ^ 0x5bd1e995) >>> 0 }];
      },
    },
  };

  // Seeded generator over S._rng for setup()/configure(), matching the kernel's step.
  function makeTools(S) {
    const rand = () => {
      S._rng = (S._rng + 0x6d2b79f5) >>> 0;
      let x = S._rng;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    return { rand, int: (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1)), pick: (arr) => arr[Math.floor(rand() * arr.length)], chance: (p) => rand() < p };
  }

  // Menu choices (chapter, Relaxed vs Challenge, carried mistake weights, mode filter) apply right after reset.
  R.configure = (S, cfg = {}) => {
    if (S.turn !== 0) return;
    // Rewind to the seed's first draw so the default menu choices reproduce reset(seed) exactly.
    S._rng = Math.imul(S.seed, 2654435761) >>> 0;
    plan(S, makeTools(S), { chapterId: DEFAULT_CHAPTER, relaxed: false, ...cfg });
    S.events = [];
  };
  R.setScenarios = setScenarios;
  R.scenarios = () => SCENARIOS;
  R.getChapters = () => IDX.ordered.map((c) => ({
    id: c.id, order: c.order, icon: c.icon, sceneIds: c.sceneIds.slice(), boss: isBoss(c.id),
    turnCount: isBoss(c.id) ? BOSS_SCENES * Math.max(...c.sceneIds.map((sid) => IDX.scenes[sid].turns.length)) : c.sceneIds.reduce((n, sid) => n + IDX.scenes[sid].turns.length, 0),
    authoredTurnCount: c.sceneIds.reduce((n, sid) => n + IDX.scenes[sid].turns.length, 0),
  }));
  R.getTurn = (turnId) => (IDX.turns[turnId] ? JSON.parse(JSON.stringify(IDX.turns[turnId])) : null);

  // One Markdown bullet for a practice log. Not part of the pure rules: date may be passed in.
  R.formatObsidianSummary = (S, pack, opts = {}) => {
    const date = opts.date || new Date().toISOString().slice(0, 10);
    const ch = pack && pack.chapters && pack.chapters[S.chapterId];
    const order = IDX.chapters[S.chapterId] ? IDX.chapters[S.chapterId].order : '?';
    const title = ch ? ch.title : S.chapterId;
    const status = R.status(S);
    const outcome = status === 'won' ? 'Completed' : status === 'lost' ? 'Out of hearts' : 'In progress';
    const done = Math.max(0, S.completedTurns);
    const pct = done ? Math.round((100 * S.firstTryCount) / done) : 0;
    const mode = S.relaxed ? 'Relaxed' : `Challenge, ${S.hearts}/${S.maxHearts} hearts left`;
    const lang = pack && pack.shortName ? pack.shortName : 'Mandarin';
    const weak = Object.entries(S.mistakeCounts || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5);
    const label = (tag) => {
      const m = pack && pack.mistakeTags && pack.mistakeTags[tag];
      return m ? `${m.label}${m.tip ? ` (${m.tip})` : ''}` : tag;
    };
    const lines = [
      `- **${date}** · Street Talk: ${lang} · Ch ${order} ${title} · ${outcome} · ${mode}`,
      `  - Score **${S.score}** · first-try accuracy **${pct}%** (${S.firstTryCount}/${done} turns) · best streak ${S.bestStreak} · hints ${S.hintsUsed || 0}`,
      weak.length ? `  - Weak spots to review: ${weak.map(([tag, n]) => `${label(tag)} x${n}`).join('; ')}` : '  - Weak spots to review: none this run',
    ];
    return lines.join('\n');
  };
  R.MODES = MODES; R.MAX_HEARTS = MAX_HEARTS; R.MAX_ATTEMPTS = MAX_ATTEMPTS; R.MAX_UNDO = MAX_UNDO;
  R.BOSS_ID = BOSS_ID; R.BOSS_SCENES = BOSS_SCENES; R.BOSS_REVIEW = BOSS_REVIEW;
  window.GAME_RULES = R;
})();
