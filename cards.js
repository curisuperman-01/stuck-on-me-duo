/* 原创卡牌数据与是非题标签定义 */
window.GAME_DATA = (() => {
  const TAGS = {
    A: { label: "是动物", q: "我是动物吗？", short: "动物" },
    F: { label: "能吃", q: "我是能吃的东西吗？", short: "能吃" },
    L: { label: "有生命", q: "我是有生命的吗？", short: "有生命" },
    P: { label: "植物相关", q: "我是植物、蔬菜、水果或菌菇本身吗？", short: "植物" },
    I: { label: "常在室内", q: "我通常会出现在屋子里面吗？", short: "室内" },
    Y: { label: "会飞", q: "我会飞吗？", short: "会飞" },
    W: { label: "水里相关", q: "我主要生活在水里，或主要在水里使用吗？", short: "水相关" },
    R: { label: "圆圆的", q: "我看起来圆圆的吗？", short: "圆形" },
    S: { label: "软乎乎", q: "我摸起来软乎乎的吗？", short: "柔软" },
    E: { label: "需要电", q: "我需要用电才能工作吗？", short: "用电" },
    T: { label: "有轮子", q: "我身上装有轮子吗？", short: "轮子" },
    C: { label: "红色为主", q: "我主要是红色的吗？", short: "红色" },
    H: { label: "单手可拿", q: "成年人能用一只手掌把我拿起来吗？", short: "小巧" },
    D: { label: "甜甜的", q: "我直接吃起来通常是甜的吗？", short: "甜味" },
    N: { label: "会发声", q: "我自己会发出叫声或声响吗？", short: "发声" },
    G: { label: "大块头", q: "我的体型比成年人还大吗？", short: "大块头" }
  };

  const TAG_GROUPS = [
    { title: "身份与生命", tags: ["A", "F", "L", "P"] },
    { title: "外形与触感", tags: ["R", "S", "C", "H"] },
    { title: "能力与动静", tags: ["Y", "W", "E", "N"] },
    { title: "场景与尺寸", tags: ["I", "T", "D", "G"] }
  ];

  // [名称, 图标, 色卡, 标签字母]
  const ANIMALS = [
    ["猫咪", "🐱", "orange", "ALIS HN".replace(/\s/g, "")],
    ["狗狗", "🐶", "orange", "ALISHN"],
    ["兔子", "🐰", "pink", "ALISH"],
    ["狐狸", "🦊", "orange", "ALSN"],
    ["熊猫", "🐼", "cream", "ALSG"],
    ["狮子", "🦁", "yellow", "ALSGN"],
    ["老虎", "🐯", "orange", "ALSGN"],
    ["大象", "🐘", "slate", "ALSGN"],
    ["长颈鹿", "🦒", "yellow", "ALGN"],
    ["斑马", "🦓", "slate", "ALGN"],
    ["猴子", "🐒", "orange", "ALHN"],
    ["考拉", "🐨", "slate", "ALSHN"],
    ["袋鼠", "🦘", "orange", "ALGN"],
    ["河马", "🦛", "purple", "ALWGN"],
    ["犀牛", "🦏", "slate", "ALGN"],
    ["棕熊", "🐻", "orange", "ALSGN"],
    ["北极熊", "🐻‍❄️", "blue", "ALSGWN"],
    ["企鹅", "🐧", "blue", "ALWHN"],
    ["海豚", "🐬", "blue", "ALWGN"],
    ["鲸鱼", "🐋", "blue", "ALWGN"],
    ["鲨鱼", "🦈", "slate", "ALWGN"],
    ["章鱼", "🐙", "pink", "ALW"],
    ["螃蟹", "🦀", "red", "ALWH"],
    ["青蛙", "🐸", "green", "ALWHN"],
    ["乌龟", "🐢", "green", "ALWH"],
    ["蛇", "🐍", "green", "ALHN"],
    ["猫头鹰", "🦉", "brown", "ALYHN"],
    ["老鹰", "🦅", "brown", "ALYGN"],
    ["鹦鹉", "🦜", "green", "ALIYHN"],
    ["松鼠", "🐿️", "orange", "ALSHN"],
    ["蝴蝶", "🦋", "purple", "ALYH"],
    ["蜗牛", "🐌", "yellow", "ALH"]
  ].map((item, i) => normalizeCard(item, "animal", i));

  const FOODS = [
    ["苹果", "🍎", "red", "FLPRDHS".replace("S", "")],
    ["香蕉", "🍌", "yellow", "FLPRHDS".replace("R", "")],
    ["草莓", "🍓", "pink", "FLPRHD"],
    ["西瓜", "🍉", "green", "FLPD"],
    ["柠檬", "🍋", "yellow", "FLPRH"],
    ["樱桃", "🍒", "red", "FLPRHD"],
    ["葡萄", "🍇", "purple", "FLPRH"],
    ["菠萝", "🍍", "yellow", "FLPD"],
    ["胡萝卜", "🥕", "orange", "FLPH"],
    ["玉米", "🌽", "yellow", "FLPH"],
    ["番茄", "🍅", "red", "FLPRH"],
    ["蘑菇", "🍄", "red", "FLPH"],
    ["牛油果", "🥑", "green", "FLPRH"],
    ["辣椒", "🌶️", "red", "FLH"],
    ["牛排", "🥩", "red", "FIH"],
    ["鸡蛋", "🥚", "cream", "FIRH"],
    ["奶酪", "🧀", "yellow", "FIHS"],
    ["牛奶", "🥛", "blue", "FIH"],
    ["面包", "🍞", "yellow", "FIHS"],
    ["蛋糕", "🍰", "pink", "FIHD"],
    ["披萨", "🍕", "orange", "FIH"],
    ["汉堡", "🍔", "yellow", "FIHR"],
    ["薯条", "🍟", "red", "FIH"],
    ["寿司", "🍣", "cream", "FIHR"],
    ["饺子", "🥟", "cream", "FIH"],
    ["面条", "🍜", "yellow", "FIH"],
    ["甜甜圈", "🍩", "pink", "FIHRD"],
    ["饼干", "🍪", "brown", "FIHRD"],
    ["巧克力", "🍫", "brown", "FIHD"],
    ["冰淇淋", "🍦", "pink", "FIHD"],
    ["爆米花", "🍿", "red", "FIHD"],
    ["布丁", "🍮", "yellow", "FIHD S".replace(" ", "")]
  ].map((item, i) => normalizeCard(item, "food", i));

  const HOME = [
    ["泰迪熊", "🧸", "brown", "ILSH"],
    ["台灯", "💡", "yellow", "EIHR"],
    ["闹钟", "⏰", "red", "EIHN"],
    ["雨伞", "☂️", "purple", "IH"],
    ["牙刷", "🪥", "blue", "IH"],
    ["镜子", "🪞", "blue", "IH"],
    ["马克杯", "☕", "cream", "IHR"],
    ["茶壶", "🫖", "pink", "IHR"],
    ["剪刀", "✂️", "orange", "IH"],
    ["铅笔", "✏️", "yellow", "IH"],
    ["书本", "📚", "red", "IR".replace("R", "") + "H"],
    ["沙发", "🛋️", "green", "ISG"],
    ["冰块", "🧊", "blue", "IHR"],
    ["电视", "📺", "slate", "EIGH"],
    ["电脑", "💻", "slate", "EIH"],
    ["手机", "📱", "blue", "EIHN"],
    ["耳机", "🎧", "purple", "EIH"],
    ["相机", "📷", "brown", "EIH"],
    ["吉他", "🎸", "orange", "IHN"],
    ["钢琴", "🎹", "slate", "IEGN"],
    ["电话", "☎️", "red", "EIRN"],
    ["钥匙", "🔑", "yellow", "IH"],
    ["挂锁", "🔒", "yellow", "IH"],
    ["蜡烛", "🕯️", "cream", "IRH"],
    ["礼物", "🎁", "pink", "IRH"],
    ["气球", "🎈", "red", "RIH S".replace(" ", "")],
    ["拖鞋", "🩴", "blue", "IH"],
    ["礼帽", "🎩", "slate", "IH"],
    ["眼镜", "👓", "brown", "IH"],
    ["背包", "🎒", "green", "ISH"],
    ["锤子", "🔨", "slate", "IHN"],
    ["电风扇", "🌀", "blue", "EIHN"]
  ].map((item, i) => normalizeCard(item, "home", i));

  const TRAVEL = [
    ["小汽车", "🚗", "red", "CTIEGN".replace("I", "")],
    ["公交车", "🚌", "yellow", "TGECN"],
    ["消防车", "🚒", "red", "TCGN"],
    ["救护车", "🚑", "cream", "TGNC"],
    ["警车", "🚓", "blue", "TGNC"],
    ["出租车", "🚕", "yellow", "TGNC"],
    ["卡车", "🚚", "orange", "TGNC"],
    ["拖拉机", "🚜", "green", "TGN"],
    ["自行车", "🚲", "blue", "T"],
    ["摩托车", "🏍️", "red", "TCN"],
    ["火车", "🚂", "slate", "TGN"],
    ["高铁", "🚄", "blue", "TGEGN".replace("EE", "E")],
    ["地铁", "🚇", "purple", "TGEGN"],
    ["飞机", "✈️", "blue", "TYG"],
    ["直升机", "🚁", "green", "TYGN"],
    ["火箭", "🚀", "red", "RYGC"],
    ["帆船", "⛵", "cream", "W"],
    ["快艇", "🚤", "orange", "WGN"],
    ["轮船", "🚢", "blue", "WG"],
    ["滑板", "🛹", "pink", "HT"],
    ["轮滑鞋", "🛼", "purple", "HT"],
    ["行李箱", "🧳", "brown", "IHT"],
    ["指南针", "🧭", "orange", "IHR"],
    ["地图", "🗺️", "green", "IH"],
    ["帐篷", "⛺", "orange", "IG"],
    ["望远镜", "🔭", "slate", "IH"],
    ["地球仪", "🌍", "blue", "IHR"],
    ["土星", "🪐", "yellow", "GR"],
    ["人造卫星", "🛰️", "slate", "YG"],
    ["飞碟", "🛸", "green", "YGNR"],
    ["风筝", "🪁", "pink", "YH"],
    ["城堡", "🏰", "cream", "G"]
  ].map((item, i) => normalizeCard(item, "travel", i));

  function normalizeCard(item, pack, index) {
    const tags = new Set(item[3].split("").filter(ch => TAGS[ch]));
    return {
      id: `${pack}-${index}`,
      name: item[0],
      emoji: item[1],
      hue: item[2],
      pack,
      tags
    };
  }

  const PACKS = [
    { id: "animal", name: "动物王国", subtitle: "毛茸茸、会飞的、还有深海巨兽", icon: "🦊", color: "#d97745", cards: ANIMALS },
    { id: "food", name: "果蔬与厨房", subtitle: "甜的、脆的、热乎乎的，统统端上桌", icon: "🍓", color: "#b8566f", cards: FOODS },
    { id: "home", name: "温馨小屋", subtitle: "从枕头边的闹钟到客厅里的沙发", icon: "🧸", color: "#4f8a78", cards: HOME },
    { id: "travel", name: "出发与远方", subtitle: "车轮、螺旋桨，还有窗外的星球", icon: "🚀", color: "#4f78a8", cards: TRAVEL },
    { id: "mixed", name: "大杂烩大乱斗", subtitle: "以上全部混在一起，每轮随机抽 24 张", icon: "🎲", color: "#8b62a8", cards: [...ANIMALS, ...FOODS, ...HOME, ...TRAVEL], mixed: true }
  ];

  return { TAGS, TAG_GROUPS, PACKS };
})();
