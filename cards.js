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

  /* ---------------- 多卡包融合与全局重名合并 ---------------- */
  // 同一事物若在多个主题包中出现（如「蝴蝶」同属动物与虫虫），共享同一张卡 ID：
  // 1) 单个包内绝不会出现同名重复牌；2) 多包混编/大杂烩时按 ID 去重。
  const BY_NAME = new Map();
  const ALL_CANONICAL = [];
  function registerCanonical(c) {
    if (!BY_NAME.has(c.name)) {
      BY_NAME.set(c.name, c);
      ALL_CANONICAL.push(c);
    }
    return BY_NAME.get(c.name);
  }
  [...ANIMALS, ...FOODS, ...HOME, ...TRAVEL].forEach(registerCanonical);

  // 条目写法：直接引用已有卡名 "蝴蝶"，或新建 [名称, emoji, 色卡, 标签字母]
  function buildPackCards(packId, items) {
    const seen = new Set();
    return items.map((item, idx) => {
      const name = typeof item === "string" ? (NAME_ALIASES[item] || item) : item[0];
      if (seen.has(name)) throw new Error(`卡包 ${packId} 内卡牌名称重复: ${name}`);
      seen.add(name);
      if (BY_NAME.has(name)) return BY_NAME.get(name);
      if (typeof item === "string") throw new Error(`卡包 ${packId} 引用了未定义卡牌: ${name}`);
      const tags = String(item[3] || "").split("").filter((ch) => TAGS[ch]).join("");
      const c = normalizeCard([name, item[1] || "", item[2] || "cream", tags], packId, idx);
      return registerCanonical(c);
    });
  }

  const PACK_DEFS = [
    { id: "animal", name: "动物王国", subtitle: "毛茸茸、会飞的，还有深海巨兽", icon: "🦊", color: "#d97745",
      items: ANIMALS.map((c) => c.name) },

    { id: "bugs", name: "虫虫世界", subtitle: "花蝴蝶、小蜜蜂与草丛里的邻居", icon: "🐞", color: "#6b9e4b",
      items: [
        "蝴蝶", "蜗牛",
        ["蜜蜂", "🐝", "yellow", "ALYHN"], ["蚂蚁", "🐜", "brown", "ALH"], ["瓢虫", "🐞", "red", "ALYH"],
        ["蜘蛛", "🕷️", "slate", "ALH"], ["毛毛虫", "🐛", "green", "ALH"], ["蟋蟀", "🦗", "brown", "ALHN"],
        ["甲虫", "🪲", "green", "ALYH"], ["蟑螂", "🪳", "brown", "ALYH"], ["蚊子", "🦟", "slate", "ALYHN"],
        ["苍蝇", "🪰", "slate", "ALYHN"], ["蝎子", "🦂", "orange", "ALH"],
        ["蜻蜓", "", "blue", "ALYH"], ["萤火虫", "", "yellow", "ALYH"], ["螳螂", "", "green", "ALH"],
        ["蚕宝宝", "", "cream", "ALSH"], ["知了", "", "brown", "ALYHN"], ["蚯蚓", "", "pink", "ALH"],
        ["蜈蚣", "", "orange", "ALH"], ["西瓜虫", "", "slate", "ALH"], ["飞蛾", "", "cream", "ALYH"],
        ["独角仙", "", "slate", "ALH"], ["竹节虫", "", "green", "ALH"], ["金龟子", "", "green", "ALH"]
      ] },

    { id: "party", name: "庆祝与派对", subtitle: "蛋糕蜡烛、礼花彩旗与欢笑时刻", icon: "🎉", color: "#d65c7a",
      items: [
        "礼物", "气球", "蜡烛", "礼帽", "爆米花", "巧克力", "饼干",
        ["生日蛋糕", "🎂", "pink", "FIHD"], ["礼花筒", "🎉", "orange", ""], ["烟花", "🎆", "purple", ""],
        ["仙女棒", "🎇", "yellow", ""], ["鞭炮", "🧨", "red", "N"], ["红包", "🧧", "red", "CH"],
        ["红灯笼", "🏮", "red", "R"], ["圣诞树", "🎄", "green", "PG"], ["南瓜灯", "🎃", "orange", "R"],
        ["香槟", "🍾", "green", "H"], ["香槟杯", "🥂", "yellow", "H"], ["啤酒杯", "🍻", "yellow", "H"],
        ["果汁", "🍹", "orange", "DH"], ["鸡尾酒", "🍸", "pink", "H"], ["纸杯蛋糕", "🧁", "pink", "FHRD"],
        ["马戏团", "🎪", "red", "G"], ["派对帽", "", "red", "H"], ["彩带", "", "purple", "H"], ["彩旗", "", "orange", "H"]
      ] },

    { id: "clothes", name: "各式衣物", subtitle: "从帽子围巾到鞋子包包，穿搭全上场", icon: "👕", color: "#5b8bc4",
      items: [
        "拖鞋", "礼帽", "眼镜", "背包",
        ["T恤", "👕", "blue", "IH"], ["领带", "👔", "red", "IH"], ["牛仔裤", "👖", "blue", "IH"],
        ["短裤", "🩳", "orange", "IH"], ["外套", "🧥", "brown", "ISH"], ["连衣裙", "👗", "pink", "IH"],
        ["泳衣", "🩱", "red", "IH"], ["袜子", "🧦", "blue", "ISH"], ["围巾", "🧣", "red", "ISH"],
        ["手套", "🧤", "yellow", "ISH"], ["运动鞋", "👟", "blue", "IH"], ["皮鞋", "👞", "brown", "IH"],
        ["高跟鞋", "👠", "red", "IH"], ["靴子", "👢", "brown", "IH"], ["登山靴", "🥾", "orange", "IH"],
        ["草帽", "👒", "yellow", "H"], ["棒球帽", "🧢", "blue", "H"], ["皇冠", "👑", "yellow", "H"],
        ["学士帽", "🎓", "slate", "H"], ["头盔", "🪖", "green", "H"], ["墨镜", "🕶️", "slate", "IH"],
        ["护目镜", "🥽", "blue", "IH"], ["手提包", "👜", "pink", "ISH"], ["公文包", "💼", "brown", "IH"],
        ["毛衣", "", "orange", "ISH"], ["背心", "", "green", "IH"]
      ] },

    { id: "produce", name: "果蔬天地", subtitle: "水灵灵的瓜果蔬菜大集合", icon: "🍎", color: "#6aa84f",
      items: [
        "苹果", "香蕉", "草莓", "西瓜", "柠檬", "樱桃", "葡萄", "菠萝", "胡萝卜", "玉米", "番茄", "蘑菇", "牛油果", "辣椒",
        ["梨", "🍐", "green", "FLPRDH"], ["桃子", "🍑", "pink", "FLPRDH"], ["芒果", "🥭", "yellow", "FLPRDH"],
        ["蓝莓", "🫐", "purple", "FLPHD"], ["猕猴桃", "🥝", "green", "FLPRH"], ["哈密瓜", "🍈", "green", "FLPRD"],
        ["茄子", "🍆", "purple", "FLPH"], ["黄瓜", "🥒", "green", "FLPH"], ["西兰花", "🥦", "green", "FLPH"],
        ["白菜", "🥬", "green", "FLPH"], ["大蒜", "🧄", "cream", "FLPH"], ["洋葱", "🧅", "purple", "FLPH"],
        ["土豆", "🥔", "brown", "FLPRH"], ["红薯", "🍠", "orange", "FLPH"], ["青椒", "🫑", "green", "FLPH"],
        ["花生", "🥜", "brown", "FPH"], ["栗子", "🌰", "brown", "FPH"], ["椰子", "🥥", "brown", "FPH"]
      ] },

    { id: "home", name: "温馨家居", subtitle: "从闹钟台灯到沙发电视的日常物件", icon: "🛋️", color: "#4f8a78",
      items: HOME.map((c) => c.name) },

    { id: "jobs", name: "职业百宝箱", subtitle: "各行各业的伙伴与他们趁手的工具", icon: "🧑‍🍳", color: "#c78b2e",
      items: [
        ["医生", "🧑‍⚕️", "blue", "LH"], ["消防员", "🧑‍🚒", "red", "LN"], ["警察", "👮", "blue", "LN"],
        ["侦探", "🕵️", "brown", "LN"], ["农民", "🧑‍🌾", "green", "LN"], ["厨师", "🧑‍🍳", "cream", "LN"],
        ["工人", "🧑‍🏭", "orange", "LN"], ["维修工", "🧑‍🔧", "slate", "LN"], ["科学家", "🧑‍🔬", "blue", "LN"],
        ["上班族", "🧑‍💼", "slate", "LN"], ["飞行员", "🧑‍✈️", "blue", "LN"], ["宇航员", "🧑‍🚀", "cream", "LN"],
        ["画家", "🧑‍🎨", "purple", "LN"], ["歌手", "🧑‍🎤", "pink", "LN"], ["学生", "🧑‍🎓", "blue", "LN"],
        ["法官", "🧑‍⚖️", "slate", "LN"], ["程序员", "🧑‍💻", "green", "LN"], ["老师", "🧑‍🏫", "orange", "LN"],
        ["护士", "", "pink", "LN"], ["快递员", "", "blue", "LN"], ["外卖员", "", "yellow", "LN"],
        ["听诊器", "🩺", "slate", "IH"], ["扳手", "🔧", "slate", "IH"], ["螺丝刀", "🪛", "orange", "IH"],
        "锤子", ["显微镜", "🔬", "slate", "EH"], ["画笔", "🖌️", "brown", "IH"],
        ["调色盘", "🎨", "purple", "IH"], ["算盘", "🧮", "brown", "IH"],
        "剪刀", "相机", "吉他"
      ] },

    { id: "kitchen", name: "厨房大乱斗", subtitle: "锅碗瓢盆与热腾腾的拿手菜", icon: "🍳", color: "#d97036",
      items: [
        "牛排", "鸡蛋", "奶酪", "牛奶", "面包", "蛋糕", "披萨", "汉堡", "薯条", "寿司", "饺子", "面条", "甜甜圈", "饼干", "巧克力", "冰淇淋", "布丁",
        ["碗", "🥣", "blue", "FHR"], ["勺子", "🥄", "slate", "IH"], ["叉子", "🍴", "slate", "IH"],
        ["菜刀", "🔪", "slate", "IH"], ["筷子", "🥢", "brown", "IH"], ["盐罐", "🧂", "cream", "IH"],
        "马克杯", "茶壶",
        ["平底锅", "", "slate", "IHR"], ["汤锅", "", "slate", "IHR"], ["电饭锅", "", "cream", "EIR"],
        ["微波炉", "", "slate", "EIR"], ["冰箱", "", "blue", "EIG"], ["砧板", "", "brown", "IH"], ["擀面杖", "", "brown", "IH"]
      ] },

    { id: "movie", name: "电影之夜", subtitle: "影院零食、场记板与大银幕角色", icon: "🎬", color: "#5d54a4",
      items: [
        "爆米花", "汉堡", "披萨", "冰淇淋", "巧克力", "饼干", "沙发", "电视",
        ["可乐", "🥤", "red", "FHR"], ["热狗", "🌭", "orange", "FHR"], ["电影票", "🎟️", "pink", "H"],
        ["场记板", "🎬", "slate", "IH"], ["放映机", "📽️", "slate", "EI"], ["摄像机", "🎥", "slate", "EH"],
        ["麦克风", "🎤", "slate", "EHN"], ["面具", "🎭", "purple", "IH"],
        ["奖杯", "🏆", "yellow", "IH"], ["外星人", "👽", "green", "L"], ["机器人", "🤖", "slate", "EG"],
        ["幽灵", "👻", "cream", "Y"], ["吸血鬼", "🧛", "purple", "LN"], ["僵尸", "🧟", "green", "LN"],
        ["魔法师", "🧙", "purple", "LN"], ["超级英雄", "🦸", "red", "LN"], ["怪兽", "👾", "purple", "G"],
        ["小丑", "🤡", "red", "LN"], ["霸王龙", "🦖", "green", "ALGN"], ["3D眼镜", "", "red", "IH"], ["红毯", "", "red", ""]
      ] },

    { id: "music", name: "音乐", subtitle: "中西乐器、音符唱片与舞台声音", icon: "🎸", color: "#9b59b6",
      items: [
        "吉他", "钢琴", "耳机",
        ["麦克风", "🎤", "slate", "EHN"], ["萨克斯", "🎷", "yellow", "IHN"], ["小号", "🎺", "yellow", "IHN"],
        ["小提琴", "🎻", "brown", "IHN"], ["班卓琴", "🪕", "orange", "IHN"], ["手风琴", "🪗", "red", "IHN"],
        ["音符", "🎵", "purple", ""], ["乐谱", "🎼", "cream", "IH"], ["磁带", "📼", "slate", "IRH"],
        ["光盘", "💿", "blue", "IR"], ["收音机", "📻", "brown", "EIN"], ["音箱", "🔊", "slate", "EIN"],
        ["笛子", "", "green", "IHN"], ["二胡", "", "brown", "IHN"], ["古筝", "", "brown", "IHN"],
        ["琵琶", "", "orange", "IHN"], ["唢呐", "", "yellow", "IHN"], ["葫芦丝", "", "brown", "IHN"],
        ["口琴", "", "slate", "IHN"], ["竖琴", "", "yellow", "IHN"], ["架子鼓", "", "red", "IHN"],
        ["木琴", "", "orange", "IHN"], ["沙锤", "", "red", "IHN"]
      ] },

    { id: "numbers", name: "数字乐园", subtitle: "0 到 9、加减乘除与几何形状", icon: "🔢", color: "#3f8fbd",
      items: [
        ["0", "", "red", "R"], ["1", "", "orange", ""], ["2", "", "yellow", ""], ["3", "", "green", ""], ["4", "", "blue", ""],
        ["5", "", "purple", ""], ["6", "", "pink", ""], ["7", "", "red", ""], ["8", "", "orange", "R"], ["9", "", "blue", "R"],
        ["加号", "", "red", ""], ["减号", "", "blue", ""], ["乘号", "", "green", ""], ["除号", "", "orange", ""],
        ["等号", "", "slate", ""], ["大于号", "", "purple", ""], ["小于号", "", "purple", ""], ["百分号", "", "pink", ""],
        ["圆形", "", "blue", "R"], ["正方形", "", "red", ""], ["三角形", "", "green", ""], ["五角星", "", "yellow", ""],
        ["心形", "", "pink", "R"], ["菱形", "", "purple", ""], ["月牙形", "", "yellow", ""], ["水滴形", "", "blue", ""]
      ] },

    { id: "history", name: "历史名人", subtitle: "课本与故事里耳熟能详的中外人物", icon: "📜", color: "#a4683c",
      items: [
        "孔子", "屈原", "秦始皇", "项羽", "刘邦", "曹操", "关羽", "诸葛亮", "华佗", "李白", "杜甫", "白居易",
        "武则天", "苏轼", "岳飞", "包青天", "花木兰", "成吉思汗", "郑和", "康熙", "乾隆",
        "牛顿", "爱因斯坦", "爱迪生", "达芬奇", "梵高", "莎士比亚", "贝多芬", "莫扎特", "居里夫人", "拿破仑", "哥伦布"
      ].map((name) => [name, "", "cream", "LN"]) },

    { id: "places", name: "奇妙去处", subtitle: "地标名胜、度假海滩与城市角落", icon: "🗼", color: "#4b92a8",
      items: [
        "城堡", "帐篷", "行李箱", "指南针", "地图",
        ["摩天轮", "🎡", "pink", "G"], ["过山车", "🎢", "orange", "G"], "马戏团",
        ["海滩", "🏖️", "yellow", "W"], ["火山", "🌋", "red", "G"], ["雪山", "🏔️", "blue", "G"],
        ["海岛", "🏝️", "green", "W"], ["喷泉", "⛲", "blue", "W"], ["医院", "🏥", "red", "IG"],
        ["学校", "🏫", "orange", "IG"], ["银行", "🏦", "slate", "IG"], ["酒店", "🏨", "purple", "IG"],
        ["邮局", "🏤", "red", "IG"], ["博物馆", "🏛️", "cream", "IG"], ["火车站", "🚉", "blue", "IG"],
        ["电影院", "🎦", "purple", "I"],
        ["埃菲尔铁塔", "", "slate", "G"], ["金字塔", "", "yellow", "G"], ["长城", "", "brown", "G"],
        ["比萨斜塔", "", "cream", "G"], ["自由女神像", "", "green", "G"], ["悉尼歌剧院", "", "cream", "W"],
        ["大本钟", "", "brown", "G"], ["东方明珠", "", "pink", "G"], ["泰姬陵", "", "cream", "G"]
      ] },

    { id: "school", name: "校园时光", subtitle: "文具课本、黑板课桌与下课铃声", icon: "🎒", color: "#e09f3e",
      items: [
        "铅笔", "书本", "剪刀", "背包", "地球仪",
        ["圆珠笔", "🖊️", "blue", "IH"], ["蜡笔", "🖍️", "red", "IH"], ["笔记本", "📒", "yellow", "IH"],
        ["三角尺", "📐", "green", "IH"], ["直尺", "📏", "orange", "IH"], ["图钉", "📌", "red", "IH"],
        ["回形针", "📎", "slate", "IH"], ["书签", "🔖", "pink", "IH"], ["铃铛", "🔔", "yellow", "HN"],
        ["扩音器", "📣", "red", "HN"], ["扫帚", "🧹", "brown", "IH"], ["椅子", "🪑", "brown", "IH"],
        ["黑板", "", "green", "IG"], ["课桌", "", "brown", "IH"], ["橡皮擦", "", "pink", "IH"],
        ["卷笔刀", "", "blue", "IH"], ["文具盒", "", "purple", "IH"], ["计算器", "", "slate", "IEH"],
        ["订书机", "", "red", "IH"], ["胶水", "", "cream", "IH"]
      ] },

    { id: "space", name: "太空与科学", subtitle: "星球火箭、实验器材与科学小发现", icon: "🔬", color: "#486db3",
      items: [
        "土星", "人造卫星", "飞碟", "望远镜", "火箭", "地球仪",
        "宇航员", "外星人", "机器人", "显微镜",
        ["流星", "🌠", "yellow", "Y"], ["月亮", "🌙", "yellow", "R"], ["太阳", "☀️", "yellow", "R"],
        ["银河", "🌌", "purple", ""], ["试管", "🧪", "green", "IH"], ["磁铁", "🧲", "red", "IH"],
        ["DNA", "🧬", "blue", ""], ["灯泡", "💡", "yellow", "EIH"], ["电池", "🔋", "green", "EH"],
        ["闪电", "⚡", "yellow", ""], ["插头", "🔌", "slate", "EH"], ["雷达", "📡", "slate", "EGN"],
        ["齿轮", "⚙️", "slate", "IH"], ["秒表", "⏱️", "orange", "IH"], ["沙漏", "⏳", "brown", "IH"],
        ["黑洞", "", "purple", ""], ["烧杯", "", "blue", "IH"]
      ] },

    { id: "sports", name: "体育运动", subtitle: "球类田径、水上冰雪与健身赛场", icon: "⚽", color: "#e05d38",
      items: [
        "滑板", "奖杯",
        ["足球", "⚽", "slate", "RH"], ["篮球", "🏀", "orange", "RH"], ["橄榄球", "🏈", "brown", "H"],
        ["棒球", "⚾", "cream", "RH"], ["网球", "🎾", "green", "RH"], ["排球", "🏐", "yellow", "RH"],
        ["台球", "🎱", "slate", "RH"], ["乒乓球", "🏓", "red", "RH"], ["羽毛球", "🏸", "cream", "H"],
        ["拳击手套", "🥊", "red", "SH"], ["高尔夫", "⛳", "green", ""], ["钓鱼", "🎣", "blue", "W"],
        ["滑雪", "⛷️", "blue", "W"], ["单板滑雪", "🏂", "orange", ""], ["滑冰鞋", "⛸️", "slate", "H"],
        ["雪橇", "🛷", "red", ""], ["举重", "🏋️", "slate", "N"], ["跑步", "🏃", "orange", "LN"],
        ["游泳", "🏊", "blue", "LW"], ["攀岩", "🧗", "brown", "LN"], ["体操", "🤸", "pink", "LN"],
        ["瑜伽", "🧘", "purple", "LN"], ["武术", "🥋", "cream", "LN"], ["击剑", "🤺", "slate", "LN"],
        ["球门", "🥅", "cream", "G"], ["金牌", "🥇", "yellow", "HR"], ["轮滑鞋", "🛼", "purple", "HT"],
        ["哨子", "", "slate", "HN"], ["哑铃", "", "slate", "IH"]
      ] },

    { id: "myth", name: "神话与传说", subtitle: "神仙神兽、西游角色与童话魔法", icon: "🐉", color: "#8e5bb7",
      items: [
        ["龙", "🐉", "green", "ALGN"], ["独角兽", "🦄", "pink", "ALYH"], ["美人鱼", "🧜", "blue", "LW"],
        ["仙女", "🧚", "pink", "LN"], "魔法师", "吸血鬼", "僵尸",
        ["精灵", "🧝", "green", "LN"], ["灯神", "🧞", "blue", "LN"],
        "幽灵",
        ["妖怪", "👹", "red", "LN"], ["天狗", "👺", "red", "LN"], ["大灰狼", "🐺", "slate", "ALN"],
        ["宝剑", "🗡️", "slate", "H"], ["盾牌", "🛡️", "orange", "IH"],
        "皇冠", "南瓜灯",
        ["孙悟空", "", "orange", "LN"], ["猪八戒", "", "pink", "LN"], ["哪吒", "", "red", "LN"], ["嫦娥", "", "purple", "LN"], ["女娲", "", "green", "LN"],
        ["凤凰", "", "red", "ALY"], ["麒麟", "", "yellow", "AL"], ["水晶鞋", "", "blue", "IH"],
        ["神灯", "", "yellow", "IH"], ["魔镜", "", "purple", "IH"], ["魔杖", "", "purple", "IH"],
        ["飞毯", "", "purple", "Y"], ["宝箱", "", "brown", "IR"], ["魔法书", "", "blue", "IH"]
      ] },

    { id: "toys", name: "玩具世界", subtitle: "积木魔方、毛绒玩偶与童年小游戏", icon: "🪁", color: "#ef7d57",
      items: [
        "泰迪熊", "风筝", "气球", "机器人",
        ["悠悠球", "🪀", "red", "IH"], ["套娃", "🪆", "red", "IH"], ["游戏手柄", "🎮", "slate", "EH"],
        ["街机摇杆", "🕹️", "red", "EH"], ["骰子", "🎲", "cream", "IH"], ["拼图", "🧩", "green", "IH"],
        ["国际象棋", "♟️", "slate", "H"], ["麻将", "🀄", "green", "IH"], ["扑克牌", "🃏", "red", "IH"],
        ["飞镖", "🎯", "red", "HR"], ["滑梯", "🛝", "orange", "G"], ["旋转木马", "🎠", "pink", "G"],
        ["泡泡", "🫧", "blue", "Y"],
        ["积木", "", "red", "H"], ["魔方", "", "blue", "IH"], ["洋娃娃", "", "pink", "ISH"],
        ["弹珠", "", "blue", "HR"], ["陀螺", "", "yellow", "HR"], ["竹蜻蜓", "", "green", "YH"],
        ["纸飞机", "", "cream", "YH"], ["水枪", "", "blue", "H"], ["毽子", "", "red", "H"],
        ["呼啦圈", "", "pink", "R"], ["万花筒", "", "purple", "H"], ["彩泥", "", "orange", "SH"], ["跳绳", "", "green", "IH"]
      ] },

    { id: "vehicles", name: "交通工具", subtitle: "陆地飞驰、水上远航与天空翱翔", icon: "🚗", color: "#4287c7",
      items: [
        "小汽车", "公交车", "消防车", "救护车", "警车", "出租车", "卡车", "拖拉机", "自行车", "摩托车",
        "火车", "高铁", "地铁", "飞机", "直升机", "帆船", "快艇", "轮船",
        ["电动车", "🛵", "pink", "ET"], ["越野车", "🚙", "green", "TGN"], ["面包车", "🚐", "blue", "TGN"], ["缆车", "🚡", "red", "YG"],
        ["热气球", "", "orange", "YR"], ["潜水艇", "", "yellow", "WG"], ["三轮车", "", "blue", "T"],
        ["滑板车", "", "green", "HT"], ["马车", "", "brown", "T"]
      ] },

    { id: "weather", name: "天气与自然", subtitle: "风霜雨雪、山川大海与花草树木", icon: "🌈", color: "#56ab91",
      items: [
        "太阳", "闪电", "火山", "雪山", "蘑菇", "月亮",
        ["多云", "⛅", "blue", ""], ["下雨", "🌧️", "blue", "W"], ["雷阵雨", "⛈️", "slate", ""],
        ["下雪", "🌨️", "blue", "W"], ["雪花", "❄️", "blue", ""], ["雪人", "☃️", "cream", "R"],
        ["龙卷风", "🌪️", "slate", ""], ["台风", "🌀", "blue", ""], ["大雾", "🌫️", "slate", ""],
        ["彩虹", "🌈", "pink", ""], ["水滴", "💧", "blue", "W"], ["海浪", "🌊", "blue", "W"],
        ["沙漠", "🏜️", "yellow", ""], ["松树", "🌲", "green", "LP"], ["大树", "🌳", "green", "LP"],
        ["枫叶", "🍁", "red", "P"], ["樱花", "🌸", "pink", "P"], ["向日葵", "🌻", "yellow", "P"],
        ["玫瑰", "🌹", "red", "P"], ["郁金香", "🌷", "pink", "P"], ["星星", "⭐", "yellow", ""], ["彗星", "☄️", "orange", "Y"]
      ] }
  ];

  // 修正跨包引用名称（保持既有卡名一致）
  const NAME_ALIASES = { "马戏团帐篷": "马戏团", "戏剧面具": "面具" };

  const THEME_PACKS = PACK_DEFS.map((def) => ({
    id: def.id,
    name: def.name,
    subtitle: def.subtitle,
    icon: def.icon,
    color: def.color,
    cards: buildPackCards(def.id, def.items.map((it) => {
      if (typeof it !== "string") return it;
      return NAME_ALIASES[it] || it;
    }))
  }));

  // 面具在 movie 包首次创建时使用的名字统一为「面具」
  const allUnique = [];
  const seenIds = new Set();
  THEME_PACKS.forEach((p) => p.cards.forEach((c) => {
    if (!seenIds.has(c.id)) { seenIds.add(c.id); allUnique.push(c); }
  }));

  const PACKS = [
    ...THEME_PACKS,
    { id: "mixed", name: "大杂烩大乱斗", subtitle: `全部 20 个主题包混编（共 ${allUnique.length} 张不重复卡牌）`, icon: "🎲", color: "#8b62a8", cards: allUnique, mixed: true }
  ];

  return { TAGS, TAG_GROUPS, PACKS, THEME_PACKS, ALL_CANONICAL: allUnique };
})();
