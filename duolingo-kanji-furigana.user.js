// ==UserScript==
// @name         Duolingo Kanji & Furigana
// @namespace    https://github.com/chentso/duolingo-enhancer-chrome-extension
// @version      1.0.0
// @description  Always display Japanese Kanji with Furigana on top in Duolingo lessons, even when Duolingo only shows Hiragana.
// @author       chentso
// @match        https://*.duolingo.com/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/chentso/duolingo-enhancer-chrome-extension/main/duolingo-kanji-furigana.user.js
// @downloadURL  https://raw.githubusercontent.com/chentso/duolingo-enhancer-chrome-extension/main/duolingo-kanji-furigana.user.js
// ==/UserScript==

(function () {
  'use strict';
  const css = ":root {\n  --dl-furigana-size: 0.58em;\n  --dl-furigana-color: inherit;\n}\n\n.dl-kanji-hidden-orig {\n  display: none !important;\n}\n\n.dl-kanji-injected {\n  display: inline;\n  font: inherit;\n  color: inherit;\n  letter-spacing: inherit;\n  line-height: 2.35;\n}\n\n:is(p, div, span, label, h1, h2, h3, h4, h5, h6):has(> .dl-kanji-injected) {\n  line-height: 2.35 !important;\n}\n\n.dl-kanji-ruby {\n  ruby-position: over;\n  ruby-align: center;\n  line-height: 2.35;\n}\n\n.dl-kanji-ruby > rt {\n  font-size: var(--dl-furigana-size, 0.58em);\n  line-height: 1.1;\n  font-weight: 500;\n  color: var(--dl-furigana-color, inherit);\n  opacity: 0.85;\n  user-select: none;\n  -webkit-user-select: none;\n  text-align: center;\n  transition: opacity 0.15s ease;\n}\n\n/* Hover-only furigana mode */\nhtml.dl-kanji-hover-only .dl-kanji-ruby > rt {\n  opacity: 0;\n}\n\nhtml.dl-kanji-hover-only .dl-kanji-ruby:hover > rt,\nhtml.dl-kanji-hover-only .dl-kanji-injected:hover .dl-kanji-ruby > rt {\n  opacity: 0.9;\n}\n";
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(css);
  } else {
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }
})();

(function (root) {
  'use strict';

  /**
   * Dictionary entries for Duolingo Japanese + JLPT N5/N4 core vocabulary.
   *
   * Formats:
   * - RAW_WORDS: [hiraganaReading, kanjiOrSegments]
   *   If kanjiOrSegments is a string, it represents [[kanjiOrSegments, hiraganaReading]].
   *   If it is an array, each element is either a plain kana string or [kanji, reading].
   */
  const RAW_WORDS = [
    // Pronouns & People
    ['わたし', '私'],
    ['わたくし', '私'],
    ['ぼく', '僕'],
    ['あなた', '貴方'],
    ['かれ', '彼'],
    ['かのじょ', '彼女'],
    ['ひと', '人'],
    ['ひとびと', '人々'],
    ['おとこ', '男'],
    ['おんな', '女'],
    ['おとこのこ', [['男', 'おとこ'], 'の', ['子', 'こ']]],
    ['おんなのこ', [['女', 'おんな'], 'の', ['子', 'こ']]],
    ['おとな', '大人'],
    ['こども', '子供'],
    ['あかちゃん', [['赤', 'あか'], 'ちゃん']],
    ['ともだち', '友達'],
    ['ゆうじん', '友人'],
    ['かぞく', '家族'],
    ['りょうしん', '両親'],
    ['ちち', '父'],
    ['はは', '母'],
    ['おとうさん', ['お', ['父', 'とう'], 'さん']],
    ['おかあさん', ['お', ['母', 'かあ'], 'さん']],
    ['あに', '兄'],
    ['あね', '姉'],
    ['おにいさん', ['お', ['兄', 'にい'], 'さん']],
    ['おねえさん', ['お', ['姉', 'ねえ'], 'さん']],
    ['おとうと', '弟'],
    ['いもうと', '妹'],
    ['おじいさん', ['お', ['祖父', 'じい'], 'さん']],
    ['おばあさん', ['お', ['祖母', 'ばあ'], 'さん']],
    ['おっと', '夫'],
    ['つま', '妻'],
    ['おくさん', [['奥', 'おく'], 'さん']],
    ['ごしゅじん', ['ご', ['主人', 'しゅじん']]],
    ['むすこ', '息子'],
    ['むすめ', '娘'],
    ['きょうだい', '兄弟'],
    ['しまい', '姉妹'],
    ['せんせい', '先生'],
    ['きょうし', '教師'],
    ['がくせい', '学生'],
    ['だいがくせい', '大学生'],
    ['こうこうせい', '高校生'],
    ['ちゅうがくせい', '中学生'],
    ['しょうがくせい', '小学生'],
    ['せいと', '生徒'],
    ['いしゃ', '医者'],
    ['かんごし', '看護師'],
    ['かいしゃいん', '会社員'],
    ['しゃいん', '社員'],
    ['てんいん', '店員'],
    ['けいさつかん', '警察官'],
    ['うんてんしゅ', '運転手'],
    ['りょうりにん', '料理人'],
    ['かしゅ', '歌手'],
    ['おんがくか', '音楽家'],
    ['がいこくじん', '外国人'],
    ['にほんじん', '日本人'],
    ['アメリカじん', ['アメリカ', ['人', 'じん']]],
    ['ちゅうごくじん', '中国人'],
    ['かんこくじん', '韓国人'],
    ['イギリスじん', ['イギリス', ['人', 'じん']]],
    ['おきゃくさん', ['お', ['客', 'きゃく'], 'さん']],
    ['みんな', '皆'],
    ['みなさん', [['皆', 'みな'], 'さん']],
    ['だれ', '誰'],
    ['どなた', '何方'],
    ['じぶん', '自分'],

    // Countries, Languages & Places
    ['にほん', '日本'],
    ['にっぽん', '日本'],
    ['ちゅうごく', '中国'],
    ['かんこく', '韓国'],
    ['とうきょう', '東京'],
    ['きょうと', '京都'],
    ['おおさか', '大阪'],
    ['ほっかいどう', '北海道'],
    ['おきなわ', '沖縄'],
    ['にほんご', '日本語'],
    ['えいご', '英語'],
    ['ちゅうごくご', '中国語'],
    ['かんこくご', '韓国語'],
    ['フランスご', ['フランス', ['語', 'ご']]],
    ['ドイツご', ['ドイツ', ['語', 'ご']]],
    ['スペインご', ['スペイン', ['語', 'ご']]],
    ['がいこく', '外国'],
    ['くに', '国'],
    ['まち', '町'],
    ['むら', '村'],
    ['しみん', '市民'],
    ['ところ', '所'],
    ['ばしょ', '場所'],
    ['いえ', '家'],
    ['うち', '家'],
    ['へや', '部屋'],
    ['だいどころ', '台所'],
    ['しんしつ', '寝室'],
    ['おふろ', ['お', ['風呂', 'ふろ']]],
    ['げんかん', '玄関'],
    ['にわ', '庭'],
    ['まど', '窓'],
    ['ドア', 'ドア'],
    ['がっこう', '学校'],
    ['しょうがっこう', '小学校'],
    ['ちゅうがっこう', '中学校'],
    ['こうこう', '高校'],
    ['だいがく', '大学'],
    ['きょうしつ', '教室'],
    ['としょかん', '図書館'],
    ['びょういん', '病院'],
    ['ぎんこう', '銀行'],
    ['ゆうびんきょく', '郵便局'],
    ['けいさつ', '警察'],
    ['こうばん', '交番'],
    ['かいしゃ', '会社'],
    ['じむしょ', '事務所'],
    ['こうじょう', '工場'],
    ['みせ', '店'],
    ['おみせ', ['お', ['店', 'みせ']]],
    ['ほんや', '本屋'],
    ['にくや', '肉屋'],
    ['さかなや', '魚屋'],
    ['やおや', '八百屋'],
    ['はなや', '花屋'],
    ['くすりや', '薬屋'],
    ['きっさてん', '喫茶店'],
    ['しょくどう', '食堂'],
    ['えき', '駅'],
    ['くうこう', '空港'],
    ['みなと', '港'],
    ['こうえん', '公園'],
    ['どうぶつえん', '動物園'],
    ['びじゅつかん', '美術館'],
    ['はくぶつかん', '博物館'],
    ['えいがかん', '映画館'],
    ['たいいくかん', '体育館'],
    ['おてら', ['お', ['寺', 'てら']]],
    ['じんじゃ', '神社'],
    ['きょうかい', '教会'],
    ['たてもの', [['建', 'た'], 'て', ['物', 'もの']]],
    ['かいだん', '階段'],
    ['いりぐち', [['入', 'い'], 'り', ['口', 'ぐち']]],
    ['でぐち', [['出', 'で'], ['口', 'ぐち']]],
    ['ちゅうしゃじょう', '駐車場'],
    ['どうろ', '道路'],
    ['みち', '道'],
    ['はし', '橋'],
    ['かど', '角'],
    ['しんごう', '信号'],

    // Directions & Positions
    ['うえ', '上'],
    ['した', '下'],
    ['まえ', '前'],
    ['うしろ', '後ろ'],
    ['みぎ', '右'],
    ['ひだり', '左'],
    ['なか', '中'],
    ['そと', '外'],
    ['となり', '隣'],
    ['ちかく', '近く'],
    ['とおく', '遠く'],
    ['あいだ', '間'],
    ['むこう', '向こう'],
    ['よこ', '横'],
    ['そば', '側'],
    ['きた', '北'],
    ['みなみ', '南'],
    ['ひがし', '東'],
    ['にし', '西'],

    // Time & Calendar
    ['いま', '今'],
    ['きょう', '今日'],
    ['あした', '明日'],
    ['あす', '明日'],
    ['きのう', '昨日'],
    ['おととい', '一昨日'],
    ['あさって', '明後日'],
    ['まいにち', '毎日'],
    ['まいあさ', '毎朝'],
    ['まいばん', '毎晩'],
    ['まいしゅう', '毎週'],
    ['まいつき', '毎月'],
    ['まいとし', '毎年'],
    ['まいねん', '毎年'],
    ['あさ', '朝'],
    ['ひる', '昼'],
    ['ゆうがた', '夕方'],
    ['ばん', '晩'],
    ['よる', '夜'],
    ['ごぜん', '午前'],
    ['ごご', '午後'],
    ['こんしゅう', '今週'],
    ['せんしゅう', '先週'],
    ['らいしゅう', '来週'],
    ['こんげつ', '今月'],
    ['せんげつ', '先月'],
    ['らいげつ', '来月'],
    ['ことし', '今年'],
    ['きょねん', '去年'],
    ['らいねん', '来年'],
    ['しゅうまつ', '週末'],
    ['やすみ', '休み'],
    ['きゅうじつ', '休日'],
    ['たんじょうび', '誕生日'],
    ['じかん', '時間'],
    ['とけい', '時計'],
    ['ふん', '分'],
    ['はん', '半'],
    ['びょう', '秒'],
    ['げつようび', '月曜日'],
    ['かようび', '火曜日'],
    ['すいようび', '水曜日'],
    ['もくようび', '木曜日'],
    ['きんようび', '金曜日'],
    ['どようび', '土曜日'],
    ['にちようび', '日曜日'],
    ['なんようび', '何曜日'],
    ['いちがつ', '一月'],
    ['にがつ', '二月'],
    ['さんがつ', '三月'],
    ['しがつ', '四月'],
    ['ごがつ', '五月'],
    ['ろくがつ', '六月'],
    ['しちがつ', '七月'],
    ['はちがつ', '八月'],
    ['くがつ', '九月'],
    ['じゅうがつ', '十月'],
    ['じゅういちがつ', '十一月'],
    ['じゅうにがつ', '十二月'],
    ['はる', '春'],
    ['なつ', '夏'],
    ['あき', '秋'],
    ['ふゆ', '冬'],
    ['きせつ', '季節'],
    ['むかし', '昔'],
    ['しょうらい', '将来'],
    ['さいきん', '最近'],
    ['さきほど', '先ほど'],

    // Numbers & Counters
    ['ひとつ', ['一', 'ひと'], ],
    ['ひとつ', [['一', 'ひと'], 'つ']],
    ['ふたつ', [['二', 'ふた'], 'つ']],
    ['みっつ', [['三', 'みっ'], 'つ']],
    ['よっつ', [['四', 'よっ'], 'つ']],
    ['いつつ', [['五', 'いつ'], 'つ']],
    ['むっつ', [['六', 'むっ'], 'つ']],
    ['ななつ', [['七', 'なな'], 'つ']],
    ['やっつ', [['八', 'やっ'], 'つ']],
    ['ここのつ', [['九', 'ここの'], 'つ']],
    ['とお', '十'],
    ['ひとり', '一人'],
    ['ふたり', '二人'],
    ['さんにん', '三人'],
    ['よにん', '四人'],
    ['なんにん', '何人'],
    ['いちばん', '一番'],
    ['はんぶん', '半分'],
    ['ぜんぶ', '全部'],
    ['すこし', '少し'],
    ['たくさん', '沢山'],
    ['おおい', '多い'],
    ['すくない', '少ない'],
    ['ひゃく', '百'],
    ['せんえん', '千円'],
    ['にせん', '二千'],
    ['さんぜん', '三千'],
    ['いちまん', '一万'],

    // Food & Drink
    ['たべもの', [['食', 'た'], 'べ', ['物', 'もの']]],
    ['のみもの', [['飲', 'の'], 'み', ['物', 'もの']]],
    ['あさごはん', [['朝', 'あさ'], 'ご', ['飯', 'はん']]],
    ['ひるごはん', [['昼', 'ひる'], 'ご', ['飯', 'はん']]],
    ['ばんごはん', [['晩', 'ばん'], 'ご', ['飯', 'はん']]],
    ['ごはん', ['ご', ['飯', 'はん']]],
    ['おべんとう', ['お', ['弁当', 'べんとう']]],
    ['りょうり', '料理'],
    ['みず', '水'],
    ['おゆ', ['お', ['湯', 'ゆ']]],
    ['おちゃ', ['お', ['茶', 'ちゃ']]],
    ['こうちゃ', '紅茶'],
    ['ぎゅうにゅう', '牛乳'],
    ['おさけ', ['お', ['酒', 'さけ']]],
    ['にく', '肉'],
    ['ぎゅうにく', '牛肉'],
    ['ぶたにく', '豚肉'],
    ['とりにく', '鶏肉'],
    ['さかな', '魚'],
    ['やさい', '野菜'],
    ['くだもの', '果物'],
    ['りんご', '林檎'],
    ['みかん', '蜜柑'],
    ['たまご', '卵'],
    ['さとう', '砂糖'],
    ['しお', '塩'],
    ['しょうゆ', '醤油'],
    ['こめ', '米'],
    ['おこめ', ['お', ['米', 'こめ']]],
    ['おにぎり', ['お', ['握', 'にぎ'], 'り']],
    ['すし', '寿司'],
    ['おすし', ['お', ['寿司', 'すし']]],
    ['さしみ', '刺身'],
    ['おさしみ', ['お', ['刺身', 'さしみ']]],
    ['みそしる', '味噌汁'],
    ['とうふ', '豆腐'],
    ['なっとう', '納豆'],
    ['つけもの', [['漬', 'つ'], 'け', ['物', 'もの']]],
    ['やきとり', [['焼', 'や'], 'き', ['鳥', 'とり']]],
    ['からあげ', [['唐揚', 'からあ'], 'げ']],
    ['ぎゅうどん', '牛丼'],
    ['おこのみやき', ['お', ['好', 'この'], 'み', ['焼', 'や'], 'き']],
    ['だいこん', '大根'],
    ['にんじん', '人参'],
    ['たまねぎ', [['玉', 'たま'], 'ねぎ']],
    ['えび', '海老'],
    ['まぐろ', '鮪'],
    ['てんぷら', '天ぷら'],
    ['うどん', '饂飩'],
    ['そば', '蕎麦'],
    ['おかし', ['お', ['菓子', 'かし']]],
    ['あめ', '雨'],
    ['アイスクリーム', 'アイスクリーム'],

    // Animals & Nature
    ['どうぶつ', '動物'],
    ['いぬ', '犬'],
    ['ねこ', '猫'],
    ['とり', '鳥'],
    ['うま', '馬'],
    ['うし', '牛'],
    ['ぶた', '豚'],
    ['ひつじ', '羊'],
    ['さる', '猿'],
    ['くま', '熊'],
    ['うさぎ', '兎'],
    ['ねずみ', '鼠'],
    ['むし', '虫'],
    ['はな', '花'],
    ['さくら', '桜'],
    ['き', '木'],
    ['もり', '森'],
    ['はやし', '林'],
    ['やま', '山'],
    ['かわ', '川'],
    ['うみ', '海'],
    ['みずうみ', '湖'],
    ['いけ', '池'],
    ['しま', '島'],
    ['そら', '空'],
    ['くも', '雲'],
    ['かぜ', '風'],
    ['ゆき', '雪'],
    ['かみなり', '雷'],
    ['たいよう', '太陽'],
    ['つき', '月'],
    ['ほし', '星'],
    ['てんき', '天気'],
    ['はれ', '晴れ'],
    ['くもり', '曇り'],
    ['しぜん', '自然'],
    ['ちきゅう', '地球'],
    ['せかい', '世界'],

    // Transport & Travel
    ['くるま', '車'],
    ['じどうしゃ', '自動車'],
    ['でんしゃ', '電車'],
    ['ちかてつ', '地下鉄'],
    ['しんかんせん', '新幹線'],
    ['じてんしゃ', '自転車'],
    ['ひこうき', '飛行機'],
    ['ふね', '船'],
    ['ばす', 'バス'],
    ['きっぷ', '切符'],
    ['ちず', '地図'],
    ['りょこう', '旅行'],
    ['けんぶつ', '見物'],
    ['かんこう', '観光'],
    ['にもつ', '荷物'],
    ['おみやげ', ['お', ['土産', 'みやげ']]],

    // Everyday Objects, Clothes & Tech
    ['ほん', '本'],
    ['ざっし', '雑誌'],
    ['しんぶん', '新聞'],
    ['てがみ', '手紙'],
    ['はがき', '葉書'],
    ['きって', '切手'],
    ['ふうとう', '封筒'],
    ['じしょ', '辞書'],
    ['えんぴつ', '鉛筆'],
    ['まんねんひつ', '万年筆'],
    ['かみ', '紙'],
    ['つくえ', '机'],
    ['いす', '椅子'],
    ['かばん', '鞄'],
    ['さいふ', '財布'],
    ['おかね', ['お', ['金', 'かね']]],
    ['かね', '金'],
    ['かぎ', '鍵'],
    ['かさ', '傘'],
    ['めがね', '眼鏡'],
    ['くつ', '靴'],
    ['くつした', '靴下'],
    ['ぼうし', '帽子'],
    ['ふく', '服'],
    ['ようふく', '洋服'],
    ['わふく', '和服'],
    ['きもの', '着物'],
    ['うわぎ', '上着'],
    ['したぎ', '下着'],
    ['しゃつ', 'シャツ'],
    ['でんわ', '電話'],
    ['けいたい', '携帯'],
    ['しゃしん', '写真'],
    ['えいが', '映画'],
    ['おんがく', '音楽'],
    ['うた', '歌'],
    ['てれび', 'テレビ'],
    ['らじお', 'ラジオ'],
    ['でんき', '電気'],
    ['れいぞうこ', '冷蔵庫'],
    ['せんたくき', '洗濯機'],
    ['そうじき', '掃除機'],
    ['さら', '皿'],
    ['おさら', ['お', ['皿', 'さら']]],
    ['はし', '箸'],
    ['ちゃわん', '茶碗'],
    ['はこ', '箱'],
    ['ふとん', '布団'],
    ['まくら', '枕'],
    ['かがみ', '鏡'],
    ['せっけん', '石鹸'],

    // Body & Health
    ['からだ', '体'],
    ['あたま', '頭'],
    ['かお', '顔'],
    ['め', '目'],
    ['みみ', '耳'],
    ['はな', '鼻'],
    ['くち', '口'],
    ['は', '歯'],
    ['くび', '首'],
    ['かた', '肩'],
    ['うで', '腕'],
    ['て', '手'],
    ['ゆび', '指'],
    ['おなか', ['お', ['腹', 'なか']]],
    ['せなか', '背中'],
    ['あし', '足'],
    ['こころ', '心'],
    ['びょうき', '病気'],
    ['くすり', '薬'],
    ['ねつ', '熱'],
    ['かぜ', '風邪'],
    ['けんこう', '健康'],

    // Study, Work & Abstract Nouns
    ['べんきょう', '勉強'],
    ['しゅくだい', '宿題'],
    ['しけん', '試験'],
    ['もんだい', '問題'],
    ['こたえ', '答え'],
    ['しつもん', '質問'],
    ['いみ', '意味'],
    ['ことば', '言葉'],
    ['かんじ', '漢字'],
    ['ぶんぽう', '文法'],
    ['れんしゅう', '練習'],
    ['せつめい', '説明'],
    ['しごと', '仕事'],
    ['かいぎ', '会議'],
    ['やくそく', '約束'],
    ['よてい', '予定'],
    ['けいかく', '計画'],
    ['じゅんび', '準備'],
    ['せいかつ', '生活'],
    ['しゅうかん', '習慣'],
    ['けいけん', '経験'],
    ['きもち', [['気持', 'きも'], 'ち']],
    ['きぶん', '気分'],
    ['あい', '愛'],
    ['ゆめ', '夢'],
    ['きぼう', '希望'],
    ['りゆう', '理由'],
    ['じじつ', '事実'],
    ['あんぜん', '安全'],
    ['きけん', '危険'],
    ['しあわせ', '幸せ'],
    ['なまえ', '名前'],
    ['でんわばんごう', '電話番号'],
    ['じゅうしょ', '住所'],
    ['ねんれい', '年齢'],
    ['しゅみ', '趣味'],
    ['うんどう', '運動'],
    ['さんぽ', '散歩'],
    ['そうじ', '掃除'],
    ['せんたく', '洗濯'],
    ['かいもの', [['買', 'か'], 'い', ['物', 'もの']]],
    ['しょくじ', '食事'],
    ['けっこん', '結婚'],
    ['りこん', '離婚'],
    ['しゅっぱつ', '出発'],
    ['とうちゃく', '到着'],
    ['あんない', '案内'],
    ['よやく', '予約'],
    ['ちゅうもん', '注文'],
    ['かいけい', '会計'],
    ['おつり', ['お', ['釣', 'つ'], 'り']],
    ['ねだん', '値段'],
    ['いろ', '色'],
    ['あか', '赤'],
    ['あお', '青'],
    ['しろ', '白'],
    ['くろ', '黒'],
    ['みどり', '緑'],
    ['きいろ', '黄色'],
    ['ちゃいろ', '茶色'],

    // Na-adjectives & Adverbs
    ['すき', [['好', 'す'], 'き']],
    ['だいすき', [['大好', 'だいす'], 'き']],
    ['きらい', [['嫌', 'きら'], 'い']],
    ['じょうず', '上手'],
    ['へた', '下手'],
    ['げんき', '元気'],
    ['しずか', '静か'],
    ['にぎやか', '賑やか'],
    ['ゆうめい', '有名'],
    ['しんせつ', '親切'],
    ['しんせん', '新鮮'],
    ['すてき', '素敵'],
    ['たいくつ', '退屈'],
    ['じゅうぶん', '十分'],
    ['ねっしん', '熱心'],
    ['けっこう', '結構'],
    ['べんり', '便利'],
    ['ふべん', '不便'],
    ['かんたん', '簡単'],
    ['ふくざつ', '複雑'],
    ['たいせつ', '大切'],
    ['だいじ', '大事'],
    ['ひつよう', '必要'],
    ['じゆう', '自由'],
    ['とくべつ', '特別'],
    ['まじめ', '真面目'],
    ['あんしん', '安心'],
    ['しんぱい', '心配'],
    ['ざんねん', '残念'],
    ['たいへん', '大変'],
    ['きれい', '綺麗'],
    ['ほんとう', '本当'],
    ['ぜんぜん', '全然'],
    ['たいがい', '大概'],
    ['たいてい', '大抵'],
    ['ときどき', '時々'],
    ['いつも', '何時も'],
    ['いっしょ', '一緒'],
    ['いっしょうけんめい', '一生懸命'],
    ['だんだん', '段々'],
    ['どんどん', '漸漸'],
    ['すぐ', '直ぐ'],
    ['もうすぐ', 'もう直ぐ'],
    ['もっと', '尤も'],
    ['とても', '迚も'],
    ['すこし', '少し'],
    ['ちょっと', '一寸'],
    ['たぶん', '多分'],
    ['かならず', '必ず'],
    ['ぜったい', '絶対'],
    ['とくに', '特に'],
    ['はじめて', [['初', 'はじ'], 'めて']],
    ['さいしょ', '最初'],
    ['さいご', '最後'],
    ['べつ', '別'],
    ['おなじ', [['同', 'おな'], 'じ']],
    ['ちがう', [['違', 'ちが'], 'う']],

    // Irregular & Special Verbs
    ['くる', [['来', 'く'], 'る']],
    ['きます', [['来', 'き'], 'ます']],
    ['きません', [['来', 'き'], 'ません']],
    ['きました', [['来', 'き'], 'ました']],
    ['きませんでした', [['来', 'き'], 'ませんでした']],
    ['きましょう', [['来', 'き'], 'ましょう']],
    ['きて', [['来', 'き'], 'て']],
    ['きた', [['来', 'き'], 'た']],
    ['こない', [['来', 'こ'], 'ない']],
    ['こなかった', [['来', 'こ'], 'なかった']],
    ['こられる', [['来', 'こ'], 'られる']],
    ['こよう', [['来', 'こ'], 'よう']],
    ['こんにちは', '今日は'],
    ['こんばんは', '今晩は'],
    ['ありがとう', '有難う'],
    ['ありがとうございます', '有難うございます'],
    ['おはよう', 'お早う'],
    ['おはようございます', 'お早うございます'],
    ['さようなら', '左様なら'],
    ['おやすみ', ['お', ['休', 'やす'], 'み']],
    ['おやすみなさい', ['お', ['休', 'やす'], 'みなさい']],
    ['いただきます', [['頂', 'いただ'], 'きます']],
    ['ごちそうさま', ['ご', ['馳走様', 'ちそうさま']]],
    ['よろしく', '宜しく'],
    ['おねがいします', ['お', ['願', 'ねが'], 'いします']],
    ['わかりました', [['分', 'わ'], 'かりました']],
    ['わかります', [['分', 'わ'], 'かります']],
    ['わかりますか', [['分', 'わ'], 'かりますか']],
    ['わかりません', [['分', 'わ'], 'かりません']],
    ['しっています', [['知', 'し'], 'っています']],
    ['しりません', [['知', 'し'], 'りません']],
    ['いいえ', 'いいえ'],
    ['はい', 'はい']
  ];

  // Note: remove accidental non-kanji greetings or keep them? Wait: in Japanese, ありがとう / こんにちは / おはよう
  // are almost universally written in hiragana! Converting こんにちは -> 今日は or ありがとう -> 有難う looks unnatural.
  // Let's keep greetings in hiragana (remove them from RAW_WORDS) so the extension feels natural!
  const GREETINGS_TO_SKIP = new Set([
    'こんにちは', 'こんばんは', 'ありがとう', 'ありがとうございます',
    'おはよう', 'おはようございます', 'さようなら', 'いいえ', 'はい',
    'おやすみ', 'おやすみなさい', 'ごちそうさま', 'よろしく',
    'いつも', 'とても', 'ちょっと', 'たぶん', 'どんどん'
  ]);

  // Personal names/surnames: only add furigana when already written in Kanji;
  // never convert hiragana names (e.g. けんさん) into guessed kanji.
  const KANJI_ONLY_NAMES = [
    ['田中', 'たなか'],
    ['山田', 'やまだ'],
    ['鈴木', 'すずき'],
    ['佐藤', 'さとう'],
    ['高橋', 'たかはし'],
    ['渡辺', 'わたなべ'],
    ['伊藤', 'いとう'],
    ['山本', 'やまもと'],
    ['中村', 'なかむら'],
    ['小林', 'こばやし'],
    ['加藤', 'かとう'],
    ['吉田', 'よしだ'],
    ['佐々木', 'ささき'],
    ['松本', 'まつもと'],
    ['井上', 'いのうえ'],
    ['木村', 'きむら'],
    ['清水', 'しみず'],
    ['山口', 'やまぐち'],
    ['池田', 'いけだ'],
    ['橋本', 'はしもと'],
    ['石川', 'いしかわ'],
    ['中山', 'なかやま'],
    ['前田', 'まえだ'],
    ['藤田', 'ふじた'],
    ['岡田', 'おかだ'],
    ['本田', 'ほんだ'],
    ['太郎', 'たろう'],
    ['花子', 'はなこ'],
    ['健二', 'けんじ'],
    ['直美', 'なおみ'],
    ['千', 'せん']
  ];

  // Ichidan (Ru-verbs): [kanji, kanjiReading, okuriganaStem]
  // Example: ['食', 'た', 'べ'] -> たべ + ます => <ruby>食<rt>た</rt></ruby>べます
  const ICHIDAN_VERBS = [
    ['食', 'た', 'べ'],
    ['見', 'み', ''],
    ['寝', 'ね', ''],
    ['起', 'お', 'き'],
    ['開', 'あ', 'け'],
    ['閉', 'し', 'め'],
    ['教', 'おし', 'え'],
    ['覚', 'おぼ', 'え'],
    ['忘', 'わす', 'れ'],
    ['借', 'か', 'り'],
    ['出', 'で', ''],
    ['入', 'い', 'れ'],
    ['着', 'き', ''],
    ['捨', 'す', 'て'],
    ['始', 'はじ', 'め'],
    ['続', 'つづ', 'け'],
    ['止', 'と', 'め'],
    ['変', 'か', 'え'],
    ['考', 'かんが', 'え'],
    ['信', 'しん', 'じ'],
    ['感', 'かん', 'じ'],
    ['調', 'しら', 'べ'],
    ['比', 'くら', 'べ'],
    ['集', 'あつ', 'め'],
    ['決', 'き', 'め'],
    ['答', 'こた', 'え'],
    ['助', 'たす', 'け'],
    ['疲', 'つか', 'れ'],
    ['生', 'う', 'まれ'],
    ['降', 'お', 'り'],
    ['浴', 'あ', 'び'],
    ['掛', 'か', 'け'],
    ['付', 'つ', 'け'],
    ['消', 'け', ''],
    ['見', 'み', 'せ'],
    ['迎', 'むか', 'え'],
    ['育', 'そだ', 'て'],
    ['別', 'わか', 'れ'],
    ['逃', 'に', 'げ'],
    ['落', 'お', 'ち'],
    ['足', 'た', 'り'],
    ['慣', 'な', 'れ'],
    ['晴', 'は', 'れ'],
    ['遅', 'おく', 'れ'],
    ['壊', 'こわ', 'れ'],
    ['汚', 'よご', 'れ'],
    ['折', 'お', 'れ'],
    ['切', 'き', 'れ'],
    ['建', 'た', 'て']
  ];

  const ICHIDAN_SUFFIXES = [
    'ます', 'ません', 'ました', 'ませんでした', 'ましょう',
    'る', 'た', 'て', 'ている', 'ています', 'ていた', 'ていました',
    'ていない', 'ていません', 'てください', 'てみる', 'てみます', 'てみた',
    'ない', 'なかった', 'なくて', 'ないで',
    'たい', 'たくない', 'たかった', 'たくなかった',
    'られる', 'られます', 'られた', 'られない', 'られません',
    'よう', 'れば', 'ろ'
  ];

  // Godan (U-verbs): [kanji, kanjiReading, type]
  // types: 'u', 'ku', 'iku', 'gu', 'su', 'tsu', 'nu', 'bu', 'mu', 'ru'
  const GODAN_VERBS = [
    ['飲', 'の', 'mu'],
    ['行', 'い', 'iku'],
    ['帰', 'かえ', 'ru'],
    ['聞', 'き', 'ku'],
    ['書', 'か', 'ku'],
    ['読', 'よ', 'mu'],
    ['話', 'はな', 'su'],
    ['買', 'か', 'u'],
    ['売', 'う', 'ru'],
    ['作', 'つく', 'ru'],
    ['使', 'つか', 'u'],
    ['会', 'あ', 'u'],
    ['待', 'ま', 'tsu'],
    ['持', 'も', 'tsu'],
    ['立', 'た', 'tsu'],
    ['座', 'すわ', 'ru'],
    ['歩', 'ある', 'ku'],
    ['走', 'はし', 'ru'],
    ['泳', 'およ', 'gu'],
    ['遊', 'あそ', 'bu'],
    ['働', 'はたら', 'ku'],
    ['休', 'やす', 'mu'],
    ['住', 'す', 'mu'],
    ['知', 'し', 'ru'],
    ['思', 'おも', 'u'],
    ['言', 'い', 'u'],
    ['歌', 'うた', 'u'],
    ['踊', 'おど', 'ru'],
    ['洗', 'あら', 'u'],
    ['払', 'はら', 'u'],
    ['送', 'おく', 'ru'],
    ['渡', 'わた', 'su'],
    ['渡', 'わた', 'ru'],
    ['乗', 'の', 'ru'],
    ['飛', 'と', 'bu'],
    ['死', 'し', 'nu'],
    ['入', 'はい', 'ru'],
    ['出', 'だ', 'su'],
    ['貸', 'か', 'su'],
    ['返', 'かえ', 'su'],
    ['押', 'お', 'su'],
    ['引', 'ひ', 'ku'],
    ['脱', 'ぬ', 'gu'],
    ['履', 'は', 'ku'],
    ['被', 'かぶ', 'ru'],
    ['取', 'と', 'ru'],
    ['撮', 'と', 'ru'],
    ['置', 'お', 'ku'],
    ['切', 'き', 'ru'],
    ['消', 'け', 'su'],
    ['開', 'ひら', 'ku'],
    ['閉', 'し', 'ru'],
    ['始', 'はじ', 'ru'],
    ['終', 'お', 'ru'],
    ['終', 'おわ', 'ru'],
    ['勝', 'か', 'tsu'],
    ['負', 'ま', 'ru'],
    ['笑', 'わら', 'u'],
    ['泣', 'な', 'ku'],
    ['怒', 'おこ', 'ru'],
    ['呼', 'よ', 'bu'],
    ['頼', 'たの', 'mu'],
    ['選', 'えら', 'bu'],
    ['探', 'さが', 'su'],
    ['見', 'み', 'ru'],
    ['直', 'なお', 'su'],
    ['直', 'なお', 'ru'],
    ['届', 'とど', 'ku'],
    ['届', 'とど', 'ru'],
    ['並', 'なら', 'bu'],
    ['並', 'なら', 'ru'],
    ['急', 'いそ', 'gu'],
    ['騒', 'さわ', 'gu'],
    ['磨', 'みが', 'ku'],
    ['咲', 'さ', 'ku'],
    ['降', 'ふ', 'ru'],
    ['吹', 'ふ', 'ku'],
    ['光', 'ひか', 'ru'],
    ['鳴', 'な', 'ku'],
    ['鳴', 'な', 'ru'],
    ['動', 'うご', 'ku'],
    ['止', 'とま', 'ru'],
    ['曲', 'まが', 'ru'],
    ['登', 'のぼ', 'ru'],
    ['滑', 'すべ', 'ru'],
    ['守', 'まも', 'ru'],
    ['祈', 'いの', 'ru'],
    ['祝', 'いわ', 'u'],
    ['願', 'ねが', 'u'],
    ['違', 'ちが', 'u'],
    ['合', 'あ', 'u'],
    ['手伝', 'てつだ', 'u'],
    ['習', 'なら', 'u'],
    ['拾', 'ひろ', 'u'],
    ['吸', 'す', 'u'],
    ['噛', 'か', 'mu'],
    ['踏', 'ふ', 'mu'],
    ['包', 'つつ', 'mu'],
    ['積', 'つ', 'mu'],
    ['進', 'すす', 'mu'],
    ['楽し', 'たのし', 'mu']
  ];

  const GODAN_ROWS = {
    u:   { a: 'わ', i: 'い', u: 'う', e: 'え', o: 'お', te: 'って', ta: 'った' },
    ku:  { a: 'か', i: 'き', u: 'く', e: 'け', o: 'こ', te: 'いて', ta: 'いた' },
    iku: { a: 'か', i: 'き', u: 'く', e: 'け', o: 'こ', te: 'って', ta: 'った' },
    gu:  { a: 'が', i: 'ぎ', u: 'ぐ', e: 'げ', o: 'ご', te: 'いで', ta: 'いだ' },
    su:  { a: 'さ', i: 'し', u: 'す', e: 'せ', o: 'そ', te: 'して', ta: 'した' },
    tsu: { a: 'た', i: 'ち', u: 'つ', e: 'て', o: 'と', te: 'って', ta: 'った' },
    nu:  { a: 'な', i: 'に', u: 'ぬ', e: 'ね', o: 'の', te: 'んで', ta: 'んだ' },
    bu:  { a: 'ば', i: 'び', u: 'ぶ', e: 'べ', o: 'ぼ', te: 'んで', ta: 'んだ' },
    mu:  { a: 'ま', i: 'み', u: 'む', e: 'め', o: 'も', te: 'んで', ta: 'んだ' },
    ru:  { a: 'ら', i: 'り', u: 'る', e: 'れ', o: 'ろ', te: 'って', ta: 'った' }
  };

  function getGodanEndings(type) {
    const r = GODAN_ROWS[type];
    return [
      r.u,
      r.i + 'ます',
      r.i + 'ません',
      r.i + 'ました',
      r.i + 'ませんでした',
      r.i + 'ましょう',
      r.i + 'たい',
      r.i + 'たくない',
      r.i + 'たかった',
      r.i + 'たくなかった',
      r.te,
      r.ta,
      r.te + 'いる',
      r.te + 'います',
      r.te + 'いた',
      r.te + 'いました',
      r.te + 'いない',
      r.te + 'いません',
      r.te + 'ください',
      r.te + 'みる',
      r.te + 'みます',
      r.a + 'ない',
      r.a + 'なかった',
      r.a + 'なくて',
      r.a + 'ないで',
      r.e + 'る',
      r.e + 'ます',
      r.e + 'ない',
      r.e + 'ません',
      r.e + 'ば',
      r.o + 'う'
    ];
  }

  // I-Adjectives: [kanji, kanjiReading, extraOkurigana]
  const I_ADJECTIVES = [
    ['大', 'おお', 'き'],
    ['小', 'ちい', 'さ'],
    ['新', 'あたら', 'し'],
    ['古', 'ふる', ''],
    ['高', 'たか', ''],
    ['安', 'やす', ''],
    ['長', 'なが', ''],
    ['短', 'みじか', ''],
    ['広', 'ひろ', ''],
    ['狭', 'せま', ''],
    ['暑', 'あつ', ''],
    ['熱', 'あつ', ''],
    ['寒', 'さむ', ''],
    ['冷', 'つめ', 'た'],
    ['暖', 'あたた', 'か'],
    ['涼', 'すず', 'し'],
    ['難', 'むずか', 'し'],
    ['易', 'やさ', 'し'],
    ['優', 'やさ', 'し'],
    ['面白', 'おもしろ', ''],
    ['楽', 'たの', 'し'],
    ['嬉', 'うれ', 'し'],
    ['悲', 'かな', 'し'],
    ['寂', 'さび', 'し'],
    ['怖', 'こわ', ''],
    ['痛', 'いた', ''],
    ['眠', 'ねむ', ''],
    ['忙', 'いそが', 'し'],
    ['早', 'はや', ''],
    ['速', 'はや', ''],
    ['遅', 'おそ', ''],
    ['近', 'ちか', ''],
    ['遠', 'とお', ''],
    ['明', 'あか', 'る'],
    ['暗', 'くら', ''],
    ['白', 'しろ', ''],
    ['黒', 'くろ', ''],
    ['赤', 'あか', ''],
    ['青', 'あお', ''],
    ['丸', 'まる', ''],
    ['重', 'おも', ''],
    ['軽', 'かる', ''],
    ['強', 'つよ', ''],
    ['弱', 'よわ', ''],
    ['若', 'わか', ''],
    ['美', 'うつく', 'し'],
    ['正', 'ただ', 'し'],
    ['珍', 'めずら', 'し'],
    ['悪', 'わる', ''],
    ['良', 'よ', ''],
    ['甘', 'あま', ''],
    ['辛', 'から', ''],
    ['苦', 'にが', ''],
    ['酸', 'す', 'っぱ'],
    ['欲', 'ほ', 'し'],
    ['凄', 'すご', ''],
    ['酷', 'ひど', ''],
    ['危', 'あぶ', 'な'],
    ['汚', 'きたな', ''],
    ['太', 'ふと', ''],
    ['細', 'ほそ', ''],
    ['可愛', 'かわい', ''],
    ['美味', 'おい', 'し'],
    ['素晴ら', 'すばら', 'し'],
    ['恥ずか', 'はずか', 'し'],
    ['懐か', 'なつか', 'し'],
    ['優し', 'やさ', '']
  ];

  const I_ADJ_SUFFIXES = [
    'い', 'くない', 'かった', 'くなかった', 'くて', 'く', 'さ'
  ];

  /**
   * Build both hiraganaMap and kanjiMap from the structured dictionary.
   */
  function buildDictionaries(customOverrides = {}) {
    const hiraganaMap = new Map();
    const kanjiMap = new Map();
    const plainVerbForms = new Set();

    function registerEntry(hiragana, segments, isPlainVerb = false) {
      if (!hiragana || !segments || segments.length === 0) return;
      if (!hiraganaMap.has(hiragana)) {
        hiraganaMap.set(hiragana, segments);
        if (isPlainVerb) plainVerbForms.add(hiragana);
      } else if (!isPlainVerb) {
        // Non-verb entry (e.g. noun/adj) clears plainVerbForms flag
        plainVerbForms.delete(hiragana);
      }
      const kanjiSurface = segments
        .map((seg) => (Array.isArray(seg) ? seg[0] : seg))
        .join('');
      if (kanjiSurface && kanjiSurface !== hiragana && !kanjiMap.has(kanjiSurface)) {
        kanjiMap.set(kanjiSurface, segments);
      }
    }

    // 1. Raw words
    for (const entry of RAW_WORDS) {
      const [reading, target] = entry;
      if (!reading || !target || GREETINGS_TO_SKIP.has(reading)) continue;
      if (typeof target === 'string') {
        if (target === reading) continue;
        registerEntry(reading, [[target, reading]]);
      } else if (Array.isArray(target)) {
        registerEntry(reading, target);
      }
    }

    // 1b. Kanji-only names (add furigana to existing Kanji names, keep hiragana names as hiragana)
    for (const [kanji, reading] of KANJI_ONLY_NAMES) {
      if (!kanjiMap.has(kanji)) {
        kanjiMap.set(kanji, [[kanji, reading]]);
      }
    }

    const PLAIN_VERB_ENDINGS = new Set([
      'る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む',
      'た', 'った', 'いた', 'いだ', 'した', 'んだ',
      'ない', 'なかった', 'わない', 'かない', 'がない', 'さない', 'たない', 'なない', 'ばない', 'まない', 'らない',
      'わなかった', 'かなかった', 'がなかった', 'さなかった', 'たなかった', 'ななかった', 'ばなかった', 'まなかった', 'らなかった'
    ]);

    // 2. Ichidan verbs
    for (const [kanji, kanjiReading, okuriStem] of ICHIDAN_VERBS) {
      for (const suffix of ICHIDAN_SUFFIXES) {
        const reading = kanjiReading + okuriStem + suffix;
        const okurigana = okuriStem + suffix;
        const segments = okurigana
          ? [[kanji, kanjiReading], okurigana]
          : [[kanji, kanjiReading]];
        registerEntry(reading, segments, PLAIN_VERB_ENDINGS.has(suffix));
      }
    }

    // 3. Godan verbs
    for (const [kanji, kanjiReading, type] of GODAN_VERBS) {
      const endings = getGodanEndings(type);
      for (const ending of endings) {
        const reading = kanjiReading + ending;
        registerEntry(reading, [[kanji, kanjiReading], ending], PLAIN_VERB_ENDINGS.has(ending));
      }
    }

    // 4. I-adjectives
    for (const [kanji, kanjiReading, extraOkuri] of I_ADJECTIVES) {
      for (const suffix of I_ADJ_SUFFIXES) {
        const okurigana = (extraOkuri || '') + suffix;
        const reading = kanjiReading + okurigana;
        registerEntry(reading, [[kanji, kanjiReading], okurigana]);
      }
    }

    // 5. Apply user custom overrides (format: { "はし": "橋[はし]" } or { "はし": "橋" })
    if (customOverrides && typeof customOverrides === 'object') {
      for (const [hiragana, spec] of Object.entries(customOverrides)) {
        const key = (hiragana || '').trim();
        const val = (spec || '').trim();
        if (!key || !val) continue;
        const segments = parseOverrideSpec(key, val);
        if (segments) {
          hiraganaMap.set(key, segments);
          const kanjiSurface = segments.map((s) => (Array.isArray(s) ? s[0] : s)).join('');
          if (kanjiSurface && kanjiSurface !== key) {
            kanjiMap.set(kanjiSurface, segments);
          }
        }
      }
    }

    return { hiraganaMap, kanjiMap, plainVerbForms };
  }

  /**
   * Parses custom override syntax like:
   * - "橋" with key "はし" => [["橋", "はし"]]
   * - "食[た]べます" => [["食", "た"], "べます"]
   */
  function parseOverrideSpec(hiraganaKey, spec) {
    if (!spec.includes('[')) {
      return [[spec, hiraganaKey]];
    }
    const segments = [];
    const regex = /([^\[\]]+?)\[([^\[\]]+?)\]/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(spec)) !== null) {
      if (match.index > lastIndex) {
        segments.push(spec.slice(lastIndex, match.index));
      }
      segments.push([match[1], match[2]]);
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < spec.length) {
      segments.push(spec.slice(lastIndex));
    }
    return segments.length > 0 ? segments : null;
  }

  const exported = {
    buildDictionaries,
    parseOverrideSpec
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.DuolingoKanjiDict = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

(function (root) {
  'use strict';

  const JAPANESE_RUN_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF々]+/g;
  const HAS_JAPANESE_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF々]/;
  const MAX_WORD_LEN = 16;

  // Common grammar endings and demonstratives that should stay in hiragana
  // rather than being partially matched by unrelated kanji nouns (e.g. しま in します -> 島).
  const GRAMMAR_KEEP_KANA = new Set([
    'します', 'しました', 'しません', 'しませんでした', 'しましょう',
    'しています', 'している', 'していた', 'していました', 'してください',
    'でした', 'でしょう', 'ではありません', 'じゃない', 'じゃありません',
    'ません', 'ました', 'ませんでした', 'ましょう',
    'ありません', 'ありました', 'あります', 'ありますか',
    'います', 'いました', 'いません', 'いましたか',
    'ください', 'ございます',
    'これ', 'それ', 'あれ', 'どれ',
    'この', 'その', 'あの', 'どの',
    'ここ', 'そこ', 'あそこ', 'どこ',
    'こちら', 'そちら', 'あちら', 'どちら',
    'から', 'まで', 'より', 'ほど', 'だけ', 'しか', 'ばかり',
    'けれど', 'けれども', 'しかし', 'そして', 'それから', 'それでは', 'では',
    'たなかさん', 'やまださん', 'すずきさん', 'さとうさん',
    'けんさん', 'けんじさん', 'なおみさん', 'たろうさん', 'はなこさん'
  ]);

  const PARTICLE_NEXT = new Set([
    'は', 'が', 'を', 'に', 'へ', 'で', 'と', 'も', 'の', 'か', 'よ', 'ね', 'や'
  ]);

  /**
   * Creates a converter instance from built dictionaries.
   */
  function createConverter(dictModule, customOverrides = {}) {
    const { hiraganaMap, kanjiMap, plainVerbForms = new Set() } =
      dictModule.buildDictionaries(customOverrides);
    const explicitSingleCharKeys = new Set(
      Object.keys(customOverrides || {}).filter((k) => k.trim().length === 1)
    );

    /**
     * Segments a contiguous Japanese run using dynamic programming to maximize
     * matched dictionary characters (preferring longer words and natural boundaries).
     *
     * @param {string} run
     * @param {'kanji_and_furigana' | 'furigana_only'} mode
     * @returns {Array<string | [string, string]>}
     */
    function segmentJapaneseRun(run, mode) {
      const n = run.length;
      const dpScore = new Int32Array(n + 1);
      const dpChoice = new Array(n); // { len, segments } or null

      for (let i = n - 1; i >= 0; i--) {
        // Option 1: leave character at i as-is
        let bestScore = dpScore[i + 1];
        let bestChoice = null;

        const maxLen = Math.min(MAX_WORD_LEN, n - i);
        for (let len = maxLen; len >= 1; len--) {
          const sub = run.slice(i, i + len);
          let segments = kanjiMap.get(sub);
          let fromHiragana = false;

          if (!segments && mode === 'kanji_and_furigana') {
            if (GRAMMAR_KEEP_KANA.has(sub) && !customOverrides[sub]) {
              segments = [sub];
            } else if (len >= 2 || explicitSingleCharKeys.has(sub)) {
              segments = hiraganaMap.get(sub);
              if (segments) fromHiragana = true;
            }
          }

          if (segments) {
            let score = len * 100 - 15 + dpScore[i + len];

            const nextIdx = i + len;
            const nextChar = nextIdx < n ? run[nextIdx] : '';
            const nextTwo = nextIdx + 2 <= n ? run.slice(nextIdx, nextIdx + 2) : '';

            // Boundary bonus: end of run, particle, or です
            if (nextIdx === n || PARTICLE_NEXT.has(nextChar) || nextTwo === 'です') {
              score += 20;
            }

            // Context check: plain-form verbs (e.g. かった = 買った) do not precede です/でした
            if (fromHiragana && plainVerbForms.has(sub) && (nextTwo === 'です' || nextTwo === 'でし')) {
              score -= 400;
            }

            if (score > bestScore) {
              bestScore = score;
              bestChoice = { len, segments };
            }
          }
        }

        dpScore[i] = bestScore;
        dpChoice[i] = bestChoice;
      }

      const output = [];
      let idx = 0;
      while (idx < n) {
        const choice = dpChoice[idx];
        if (choice) {
          for (const seg of choice.segments) {
            output.push(seg);
          }
          idx += choice.len;
        } else {
          // Merge consecutive plain strings
          const ch = run[idx];
          if (output.length > 0 && typeof output[output.length - 1] === 'string') {
            output[output.length - 1] += ch;
          } else {
            output.push(ch);
          }
          idx += 1;
        }
      }

      return output;
    }

    /**
     * Converts a plain text string into an array of segments:
     * - string: plain text
     * - [kanji, furigana]: ruby annotation
     *
     * @param {string} text
     * @param {'kanji_and_furigana' | 'furigana_only'} mode
     * @returns {{ changed: boolean, segments: Array<string | [string, string]>, wordCount: number }}
     */
    function convertText(text, mode = 'kanji_and_furigana') {
      if (!text || !HAS_JAPANESE_RE.test(text)) {
        return { changed: false, segments: [text], wordCount: 0 };
      }

      const segments = [];
      let lastIndex = 0;
      let wordCount = 0;
      let changed = false;

      JAPANESE_RUN_RE.lastIndex = 0;
      let match;
      while ((match = JAPANESE_RUN_RE.exec(text)) !== null) {
        if (match.index > lastIndex) {
          segments.push(text.slice(lastIndex, match.index));
        }

        const run = match[0];
        const runSegments = segmentJapaneseRun(run, mode);
        for (const seg of runSegments) {
          if (Array.isArray(seg)) {
            changed = true;
            wordCount += 1;
          }
          segments.push(seg);
        }

        lastIndex = JAPANESE_RUN_RE.lastIndex;
      }

      if (lastIndex < text.length) {
        segments.push(text.slice(lastIndex));
      }

      return { changed, segments, wordCount };
    }

    /**
     * Converts text to an HTML string with <ruby> tags (useful for testing/debugging).
     */
    function convertToHTML(text, mode = 'kanji_and_furigana') {
      const { segments } = convertText(text, mode);
      return segments
        .map((seg) => {
          if (Array.isArray(seg)) {
            return `<ruby>${escapeHtml(seg[0])}<rt>${escapeHtml(seg[1])}</rt></ruby>`;
          }
          return escapeHtml(seg);
        })
        .join('');
    }

    return {
      convertText,
      convertToHTML,
      hiraganaMap,
      kanjiMap
    };
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const exported = {
    createConverter,
    HAS_JAPANESE_RE
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.DuolingoKanjiConverter = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

(function () {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    mode: 'kanji_and_furigana', // 'kanji_and_furigana' | 'furigana_only'
    furiganaSize: 58,           // percentage (45 - 85)
    hoverOnly: false,
    customOverrides: {}         // { "はし": "橋[はし]" }
  };

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT',
    'SELECT', 'OPTION', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO',
    'RT', 'RP', 'CODE', 'PRE'
  ]);

  const NON_LEAF_BLOCK_TAGS = new Set([
    'DIV', 'P', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'NAV', 'MAIN', 'ASIDE',
    'UL', 'OL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH',
    'BUTTON', 'A', 'FORM', 'FIELDSET', 'IMG', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO',
    'INPUT', 'TEXTAREA', 'SELECT', 'IFRAME'
  ]);

  const HAS_KANA_RE = /[\u3040-\u309F\u30A0-\u30FF]/;

  let settings = { ...DEFAULT_SETTINGS };
  let converter = null;
  let observer = null;
  let isMutating = false;

  // Track original Text nodes -> { original, container, wordCount }
  const trackedNodes = new Map();
  // Track inline phrase containers (e.g. split <ruby>/<span>) -> { hiddenElements, hiddenTexts, container, wordCount }
  const trackedContainers = new Map();
  // Track already-dismissed app upsell buttons/modals
  const dismissedPrompts = new WeakSet();

  function dismissAppUpsell(rootNode = document.body) {
    if (!rootNode || rootNode.nodeType !== Node.ELEMENT_NODE) return;

    const candidates = rootNode.matches('[role="dialog"], [aria-modal="true"]')
      ? [rootNode]
      : Array.from(rootNode.querySelectorAll('[role="dialog"], [aria-modal="true"], div, section'));

    for (const el of candidates) {
      if (!el.isConnected || dismissedPrompts.has(el)) continue;
      // Avoid matching huge top-level app wrappers
      if (el === document.body || el === document.documentElement) continue;

      const text = (el.textContent || '').toLowerCase();
      if (!text.includes('continue in browser')) continue;
      if (
        !text.includes('get the full experience') &&
        !text.includes('continue in app') &&
        !text.includes('duolingo app')
      ) {
        continue;
      }

      // Prefer the innermost container that holds both the message and button
      const hasInnerMatch = Array.from(el.children).some((child) => {
        const ct = (child.textContent || '').toLowerCase();
        return ct.includes('continue in browser') && (ct.includes('duolingo app') || ct.includes('continue in app'));
      });
      if (hasInnerMatch) continue;

      dismissedPrompts.add(el);

      const buttons = el.querySelectorAll('button, a, [role="button"]');
      let clicked = false;
      for (const btn of buttons) {
        const bt = (btn.textContent || '').trim().toLowerCase();
        if (bt === 'continue in browser' || bt.includes('continue in browser')) {
          btn.click();
          clicked = true;
          break;
        }
      }

      if (!clicked) {
        el.style.setProperty('display', 'none', 'important');
      }
    }
  }

  function rebuildConverter() {
    converter = globalThis.DuolingoKanjiConverter.createConverter(
      globalThis.DuolingoKanjiDict,
      settings.customOverrides
    );
  }

  function applyVisualSettings() {
    const root = document.documentElement;
    if (!root) return;
    const sizeEm = Math.max(40, Math.min(90, Number(settings.furiganaSize) || 58)) / 100;
    root.style.setProperty('--dl-furigana-size', `${sizeEm}em`);
    root.classList.toggle('dl-kanji-hover-only', Boolean(settings.hoverOnly));
  }

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.classList.contains('dl-kanji-injected')) return true;
    if (el.classList.contains('dl-kanji-hidden-orig')) return true;
    if (el.isContentEditable) return true;
    if (el.closest('.dl-kanji-injected, .dl-kanji-hidden-orig, [contenteditable="true"], [contenteditable=""]')) {
      return true;
    }
    return false;
  }

  const PURE_KANA_RE = /^[\u3040-\u309F\u30A0-\u30FFー]+$/;

  /**
   * Returns true if `el` already has Duolingo's non-<ruby> furigana rendered
   * visually above it (a smaller, pure-kana sibling element positioned above `el`).
   */
  function hasVisualFuriganaAbove(el) {
    if (!el || typeof window === 'undefined' || !window.getComputedStyle) return false;
    let cur = el;
    for (let depth = 0; depth < 3 && cur && cur.parentElement; depth++) {
      const parent = cur.parentElement;
      if (parent.children.length >= 2) {
        const curRect = cur.getBoundingClientRect();
        const curSize = parseFloat(window.getComputedStyle(cur).fontSize) || 0;
        if (curSize > 0 && curRect.height > 0 && curRect.width > 0) {
          for (const sib of parent.children) {
            if (sib === cur) continue;
            if (sib.classList.contains('dl-kanji-injected') || sib.classList.contains('dl-kanji-hidden-orig')) {
              continue;
            }
            const sibText = (sib.textContent || '').trim();
            if (!sibText || !PURE_KANA_RE.test(sibText)) continue;
            const sibSize = parseFloat(window.getComputedStyle(sib).fontSize) || 0;
            if (sibSize <= 0 || sibSize >= curSize * 0.85) continue;
            const sibRect = sib.getBoundingClientRect();
            if (sibRect.height <= 0 || sibRect.width <= 0) continue;
            const horizOverlap =
              sibRect.right > curRect.left - 8 && sibRect.left < curRect.right + 8;
            const isAbove = sibRect.top < curRect.top + curRect.height * 0.45;
            if (horizOverlap && isAbove) {
              return true;
            }
          }
        }
      }
      cur = parent;
    }
    return false;
  }

  /**
   * Returns true if `el` already contains Duolingo's own Japanese furigana (<rt> with kana).
   */
  function hasExistingJapaneseFurigana(el) {
    const rts = el.querySelectorAll('rt');
    for (const rt of rts) {
      if (HAS_KANA_RE.test(rt.textContent || '')) {
        return true;
      }
    }
    return false;
  }

  /**
   * Extracts visible base text from an element, ignoring <rt> and <rp>.
   */
  function getBaseText(el) {
    let text = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest('rt, rp, .dl-kanji-injected, .dl-kanji-hidden-orig')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let current;
    while ((current = walker.nextNode())) {
      text += current.nodeValue;
    }
    return text;
  }

  /**
   * Checks if an element is an inline phrase container (e.g. <span dir="ltr">
   * containing split <ruby> or <span> characters) that should be processed as one unit.
   */
  const PHRASE_CONTAINER_TAGS = new Set([
    'SPAN', 'RUBY', 'P', 'LABEL', 'BUTTON', 'DIV', 'B', 'STRONG', 'EM', 'I',
    'H1', 'H2', 'H3', 'H4', 'H5', 'H6'
  ]);

  function isInlinePhraseContainer(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (!PHRASE_CONTAINER_TAGS.has(el.tagName)) return false;
    if (shouldSkipElement(el)) return false;
    if (trackedContainers.has(el)) return false;

    // Must have element children (otherwise text node walker handles it directly)
    if (el.children.length === 0) return false;

    // Must not contain interactive/media descendants or separate text-bearing block badges
    for (const desc of el.querySelectorAll('*')) {
      if (desc.classList.contains('dl-kanji-injected')) return false;
      const tag = desc.tagName;
      if (
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
        tag === 'IMG' || tag === 'SVG' || tag === 'CANVAS' ||
        tag === 'VIDEO' || tag === 'AUDIO' || tag === 'IFRAME' ||
        tag === 'BUTTON' || tag === 'A'
      ) {
        return false;
      }
      if (NON_LEAF_BLOCK_TAGS.has(tag) && (desc.textContent || '').trim().length > 0) {
        return false;
      }
    }

    if (el.tagName === 'RUBY' && hasExistingJapaneseFurigana(el)) return false;
    if (hasVisualFuriganaAbove(el)) return false;
    if (el.tagName !== 'RUBY' && hasExistingJapaneseFurigana(el)) {
      // Only skip if there is no bare kanji/kana outside existing <ruby> tags
      let bareText = '';
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          bareText += child.nodeValue;
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'RUBY') {
          bareText += getBaseText(child);
        }
      }
      if (!globalThis.DuolingoKanjiConverter.HAS_JAPANESE_RE.test(bareText)) {
        return false;
      }
    }

    const baseText = getBaseText(el);
    if (!baseText || !baseText.trim()) return false;
    return globalThis.DuolingoKanjiConverter.HAS_JAPANESE_RE.test(baseText);
  }

  function buildInjectedSpan(segments) {
    const span = document.createElement('span');
    span.className = 'dl-kanji-injected';
    span.setAttribute('data-dl-kanji', '1');

    for (const seg of segments) {
      if (Array.isArray(seg)) {
        const ruby = document.createElement('ruby');
        ruby.className = 'dl-kanji-ruby';
        ruby.appendChild(document.createTextNode(seg[0]));

        const rt = document.createElement('rt');
        rt.textContent = seg[1];
        ruby.appendChild(rt);

        span.appendChild(ruby);
      } else {
        span.appendChild(document.createTextNode(seg));
      }
    }

    return span;
  }

  function processPhraseContainer(el) {
    if (!settings.enabled || !converter) return false;
    if (!isInlinePhraseContainer(el)) return false;

    const baseText = getBaseText(el);
    const result = converter.convertText(baseText, settings.mode);
    if (!result.changed) return false;

    const container = buildInjectedSpan(result.segments);
    const hiddenElements = [];
    const hiddenTexts = [];

    isMutating = true;
    try {
      for (const child of Array.from(el.childNodes)) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          child.classList.add('dl-kanji-hidden-orig');
          hiddenElements.push(child);
        } else if (child.nodeType === Node.TEXT_NODE && child.nodeValue !== '') {
          hiddenTexts.push({ node: child, original: child.nodeValue });
          child.nodeValue = '';
        }
      }
      el.appendChild(container);
      trackedContainers.set(el, {
        hiddenElements,
        hiddenTexts,
        container,
        wordCount: result.wordCount
      });
    } finally {
      isMutating = false;
    }
    return true;
  }

  function processTextNode(textNode) {
    if (!settings.enabled || !converter) return;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
    if (trackedNodes.has(textNode)) return;

    const parent = textNode.parentElement;
    if (!parent || shouldSkipElement(parent)) return;
    if (parent.closest('rt, rp')) return;

    // If inside a <ruby> that already has Japanese furigana, skip
    const rubyAncestor = parent.closest('ruby');
    if (rubyAncestor && hasExistingJapaneseFurigana(rubyAncestor)) return;
    if (hasVisualFuriganaAbove(parent)) return;

    const text = textNode.nodeValue;
    if (!text || !text.trim()) return;
    if (!globalThis.DuolingoKanjiConverter.HAS_JAPANESE_RE.test(text)) return;

    const result = converter.convertText(text, settings.mode);
    if (!result.changed) return;

    const container = buildInjectedSpan(result.segments);

    isMutating = true;
    try {
      trackedNodes.set(textNode, {
        original: text,
        container,
        wordCount: result.wordCount
      });
      textNode.nodeValue = '';
      parent.insertBefore(container, textNode.nextSibling);
    } finally {
      isMutating = false;
    }
  }

  function scanSubtree(rootNode) {
    if (!settings.enabled || !rootNode) return;

    if (rootNode.nodeType === Node.TEXT_NODE) {
      processTextNode(rootNode);
      return;
    }

    if (rootNode.nodeType !== Node.ELEMENT_NODE) return;
    if (shouldSkipElement(rootNode)) return;

    // 1. Check inline phrase containers bottom-up (innermost first)
    const candidates = [rootNode, ...rootNode.querySelectorAll('*')].reverse();
    for (const el of candidates) {
      if (!el.isConnected || shouldSkipElement(el)) continue;
      if (el.querySelector('.dl-kanji-injected')) continue;
      processPhraseContainer(el);
    }

    // 2. Process remaining standalone text nodes
    const walker = document.createTreeWalker(
      rootNode,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p || shouldSkipElement(p)) return NodeFilter.FILTER_REJECT;
          if (p.closest('rt, rp')) return NodeFilter.FILTER_REJECT;
          let anc = p;
          while (anc) {
            if (trackedContainers.has(anc)) return NodeFilter.FILTER_REJECT;
            anc = anc.parentElement;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      nodes.push(current);
    }

    for (const node of nodes) {
      processTextNode(node);
    }
  }

  function restoreNode(textNode) {
    const entry = trackedNodes.get(textNode);
    if (!entry) return;

    isMutating = true;
    try {
      if (textNode.parentNode && textNode.nodeValue === '') {
        textNode.nodeValue = entry.original;
      }
      if (entry.container && entry.container.parentNode) {
        entry.container.parentNode.removeChild(entry.container);
      }
      trackedNodes.delete(textNode);
    } finally {
      isMutating = false;
    }
  }

  function restoreContainer(el) {
    const entry = trackedContainers.get(el);
    if (!entry) return;

    isMutating = true;
    try {
      for (const childEl of entry.hiddenElements) {
        if (childEl && childEl.classList) {
          childEl.classList.remove('dl-kanji-hidden-orig');
        }
      }
      for (const item of entry.hiddenTexts) {
        if (item.node && item.node.parentNode && item.node.nodeValue === '') {
          item.node.nodeValue = item.original;
        }
      }
      if (entry.container && entry.container.parentNode) {
        entry.container.parentNode.removeChild(entry.container);
      }
      trackedContainers.delete(el);
    } finally {
      isMutating = false;
    }
  }

  function restoreAll() {
    for (const textNode of Array.from(trackedNodes.keys())) {
      restoreNode(textNode);
    }
    for (const el of Array.from(trackedContainers.keys())) {
      restoreContainer(el);
    }
    isMutating = true;
    try {
      document.querySelectorAll('.dl-kanji-injected').forEach((el) => el.remove());
      document.querySelectorAll('.dl-kanji-hidden-orig').forEach((el) => {
        el.classList.remove('dl-kanji-hidden-orig');
      });
    } finally {
      isMutating = false;
    }
  }

  function cleanupDisconnected() {
    for (const [textNode, entry] of trackedNodes.entries()) {
      if (!textNode.isConnected) {
        if (entry.container && entry.container.parentNode) {
          isMutating = true;
          try {
            entry.container.parentNode.removeChild(entry.container);
          } finally {
            isMutating = false;
          }
        }
        trackedNodes.delete(textNode);
      }
    }
    for (const [el] of trackedContainers.entries()) {
      if (!el.isConnected) {
        trackedContainers.delete(el);
      }
    }
  }

  function handleMutations(mutations) {
    if (isMutating || !settings.enabled) return;

    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        const target = mutation.target;
        if (trackedNodes.has(target)) {
          if (target.nodeValue !== '') {
            const entry = trackedNodes.get(target);
            isMutating = true;
            try {
              if (entry.container && entry.container.parentNode) {
                entry.container.parentNode.removeChild(entry.container);
              }
              trackedNodes.delete(target);
            } finally {
              isMutating = false;
            }
            processTextNode(target);
          }
        } else {
          processTextNode(target);
        }
      } else if (mutation.type === 'childList') {
        if (mutation.removedNodes.length > 0) {
          cleanupDisconnected();
        }
        for (const added of mutation.addedNodes) {
          if (
            added.nodeType === Node.ELEMENT_NODE &&
            added.classList &&
            added.classList.contains('dl-kanji-injected')
          ) {
            continue;
          }
          if (added.nodeType === Node.ELEMENT_NODE) {
            dismissAppUpsell(added);
          }
          scanSubtree(added);
        }
      }
    }
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(handleMutations);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function getStats() {
    let wordsEnhanced = 0;
    for (const [textNode, entry] of trackedNodes.entries()) {
      if (textNode.isConnected) {
        wordsEnhanced += entry.wordCount;
      }
    }
    for (const [el, entry] of trackedContainers.entries()) {
      if (el.isConnected) {
        wordsEnhanced += entry.wordCount;
      }
    }
    return { wordsEnhanced };
  }

  function loadAndApplySettings(newSettings) {
    settings = { ...DEFAULT_SETTINGS, ...newSettings };
    applyVisualSettings();
    restoreAll();
    dismissAppUpsell(document.body);
    if (settings.enabled) {
      rebuildConverter();
      scanSubtree(document.body);
    }
  }

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync;
  }

  function loadUserscriptSettings() {
    try {
      if (typeof GM_getValue === 'function') {
        const raw = GM_getValue('dl_kanji_settings', null);
        if (raw) {
          return { ...DEFAULT_SETTINGS, ...(typeof raw === 'string' ? JSON.parse(raw) : raw) };
        }
      } else if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem('dl_kanji_settings');
        if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch (_e) {
      // ignore storage parse errors
    }
    return { ...DEFAULT_SETTINGS };
  }

  function saveUserscriptSettings(next) {
    try {
      const json = JSON.stringify(next);
      if (typeof GM_setValue === 'function') {
        GM_setValue('dl_kanji_settings', json);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('dl_kanji_settings', json);
      }
    } catch (_e) {
      // ignore storage write errors
    }
  }

  function registerUserscriptMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;

    GM_registerMenuCommand('Toggle Kanji & Furigana (On/Off)', () => {
      const next = { ...settings, enabled: !settings.enabled };
      saveUserscriptSettings(next);
      loadAndApplySettings(next);
    });

    GM_registerMenuCommand('Toggle Hover-Only Furigana', () => {
      const next = { ...settings, hoverOnly: !settings.hoverOnly };
      saveUserscriptSettings(next);
      loadAndApplySettings(next);
    });

    GM_registerMenuCommand('Switch Mode (Hiragana→Kanji / Kanji-only)', () => {
      const nextMode = settings.mode === 'kanji_and_furigana' ? 'furigana_only' : 'kanji_and_furigana';
      const next = { ...settings, mode: nextMode };
      saveUserscriptSettings(next);
      loadAndApplySettings(next);
    });
  }

  function cleanupInstance() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    restoreAll();
  }

  function init() {
    if (typeof window !== 'undefined' && typeof window.__dlKanjiCleanup === 'function') {
      try {
        window.__dlKanjiCleanup();
      } catch (_e) {
        // ignore cleanup errors from invalidated previous instance
      }
    }
    if (typeof window !== 'undefined') {
      window.__dlKanjiCleanup = cleanupInstance;
    }

    if (hasChromeStorage()) {
      const storageChangeListener = (_changes, area) => {
        if (area !== 'sync') return;
        try {
          chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
            loadAndApplySettings(stored);
          });
        } catch (_e) {
          cleanupInstance();
        }
      };

      chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
        loadAndApplySettings(stored);
        startObserver();
      });

      chrome.storage.onChanged.addListener(storageChangeListener);

      if (chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
          if (msg && msg.type === 'GET_STATS') {
            sendResponse(getStats());
          } else if (msg && msg.type === 'RESCAN') {
            loadAndApplySettings(settings);
            sendResponse(getStats());
          }
        });
      }
    } else {
      loadAndApplySettings(loadUserscriptSettings());
      startObserver();
      registerUserscriptMenu();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
