/* 撮合引擎实战主线 · 课程数据
 * 链上订单簿撮合：从订单结构到可部署的撮合合约。
 * 纯教学，不接真实资金、无真实交易入口。
 */
(function(global){
'use strict';

var STEPS=[
/* ============ 阶段一：订单簿基础 ============ */
{
  id:'m1', phase:'阶段一 · 订单簿基础', title:'订单结构与订单类型', file:'OrderBook.sol',
  goal:'撮合引擎的原子单位是订单。先把订单要携带的信息和它的生命周期状态定义清楚。',
  code:`// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title 链上订单簿撮合引擎（教学）
library Types {
    enum Side  { Buy, Sell }
    enum Type  { Limit, Market }
    enum State { Open, Partial, Filled, Cancelled }

    struct Order {
        uint256 id;          // 订单序号（时间优先依据）
        address owner;       // 下单人
        Side    side;        // 买 / 卖
        Type    orderType;   // 限价 / 市价
        uint256 price;       // 限价（18 位精度）
        uint256 amount;      // 原始数量
        uint256 filled;      // 已成交数量
        uint256 timestamp;   // 挂单时间
        State   state;
    }
}`,
  points:[
    ['订单是状态机','Open → Partial → Filled，或中途 Cancelled。每一步状态迁移都要清晰，否则撮合时会算错剩余量。'],
    ['id 兼作时间戳','用自增 id 而不是 block.timestamp 判定先后——同一区块内时间戳相同，id 才能严格表达时间优先。'],
    ['price 与 amount 分精度','price 用 18 位定点，amount 用代币精度。两者不要混用，换算统一在结算层做。']
  ],
  note:'易错点：市价单 price=0，但不要拿 0 去比较排序——市价单要单独走吃掉对手盘的逻辑，不进限价队列。',
  check:'问自己：为什么 filled 要单独存而不从成交记录反推？答：撮合是高频操作，存剩余量能 O(1) 判断订单是否完成。'
},
{
  id:'m2', phase:'阶段一 · 订单簿基础', title:'订单簿容器与双向队列', file:'OrderBook.sol',
  goal:'订单簿有两面：买盘 bids 与卖盘 asks。买单价格从高到低，卖盘从低到高，最优价永远在队首。',
  code:`contract OrderBook {
    using Types for Types.Order;

    uint256 public nextOrderId = 1;

    // 价格档位 => 该档位的订单 id 队列
    mapping(uint256 => uint256[]) public bidLevels;   // 买盘：价高优先
    mapping(uint256 => uint256[]) public askLevels;   // 卖盘：价低优先
    uint256[] public bidPrices;                        // 已挂买单价格列表
    uint256[] public askPrices;                        // 已挂卖单价格列表

    mapping(uint256 => Types.Order) public orders;

    // 最优买价 / 最优卖价
    function bestBid() public view returns (uint256) {
        return bidPrices.length > 0 ? bidPrices[0] : 0;
    }
    function bestAsk() public view returns (uint256) {
        return askPrices.length > 0 ? askPrices[0] : 0;
    }
}`,
  points:[
    ['价格档位 + 队列','每个价位是一个队列，先进先出保证时间优先。这是订单簿最经典的建模方式。'],
    ['为什么不用单一排序数组','Solidity 没有内置有序结构，数组插入是 O(n)。教学版用数组演示原理，生产用堆或跳表。'],
    ['最优价要可 O(1) 读','撮合每轮都要看最优买卖价，所以单独维护 price 列表，避免遍历所有档位。']
  ],
  note:'易错点：bidPrices 必须始终保持降序、askPrices 升序。任何一次插入破坏了这个不变式，撮合就会错价。',
  check:'问自己：bestBid=0 代表什么？答：买盘为空。所以价格不能真的挂 0，否则无法区分"空盘"和"挂了 0 价"。'
},
{
  id:'m3', phase:'阶段一 · 订单簿基础', title:'下单与挂单', file:'OrderBook.sol',
  goal:'写第一个改变订单簿的函数：创建订单、找档位、插入队列。',
  code:`function placeLimitOrder(uint256 price, uint256 amount, Types.Side side)
    external returns (uint256 orderId)
{
    require(price > 0 && amount > 0, "invalid order");

    orderId = nextOrderId++;
    orders[orderId] = Types.Order({
        id: orderId, owner: msg.sender, side: side,
        orderType: Types.Type.Limit, price: price,
        amount: amount, filled: 0, timestamp: block.timestamp,
        state: Types.State.Open
    });

    if (side == Types.Side.Buy) {
        _insertLevel(bidPrices, bidLevels[price], price);
    } else {
        _insertLevel(askPrices, askLevels[price], price);
    }
    emit OrderPlaced(orderId, msg.sender, side, price, amount);
}

// 在价格列表中找到正确插入位置：买盘降序，卖盘升序
function _insertLevel(uint256[] storage prices, uint256[] storage queue, uint256 price) internal {
    if (queue.length == 0) { prices.push(price); return; }   // 简化：同档已有订单
}`,
  points:[
    ['自增 id 保证时间优先','nextOrderId 单调递增，队列内按 id 排序即可实现"先挂先成交"。'],
    ['挂单先入簿，再尝试撮合','标准流程是先挂进订单簿，再调用撮合循环吃掉对手盘。这样成交记录完整。'],
    ['事件不能省','OrderPlaced 让前端重建订单簿。链上状态查询昂贵，事件是主要的同步手段。']
  ],
  note:'易错点：这里的 _insertLevel 是简化版，真实实现要处理价格列表的排序插入与档位合并——这是撮合引擎最容易写错的地方。',
  check:'问自己：限价买单 price=2000 意味着什么？答：愿意以不高于 2000 的价格买入，撮合时只能吃 price≤2000 的卖单。'
},

/* ============ 阶段二：撮合逻辑 ============ */
{
  id:'m4', phase:'阶段二 · 撮合逻辑', title:'价格优先与时间优先', file:'Matching.sol',
  goal:'撮合的两条铁律：更好的价格先成交；同价格下先挂单先成交。',
  code:`// 判断新挂单能否与对手盘成交
function _crosses(Types.Order memory taker, uint256 makerPrice) internal pure returns (bool) {
    if (taker.side == Types.Side.Buy) {
        return taker.price >= makerPrice;      // 买单出价 ≥ 卖价
    } else {
        return taker.price <= makerPrice;      // 卖单要价 ≤ 买价
    }
}

// 同价位队列：按 id（时间）从队首吃起
function _bestMakerQueue(Types.Order memory taker) internal view returns (uint256[] storage) {
    if (taker.side == Types.Side.Buy) {
        return askLevels[askPrices[0]];        // 吃最优卖价
    } else {
        return bidLevels[bidPrices[0]];        // 吃最优买价
    }
}

// 价差：买一卖一之间的空间
function spread() public view returns (uint256) {
    if (bestBid() == 0 || bestAsk() == 0) return 0;
    return bestAsk() > bestBid() ? bestAsk() - bestBid() : 0;
}`,
  points:[
    ['crossed 判定是核心','买单价 ≥ 卖单价才有交集。撮合循环每一轮都用它判断是否继续。'],
    ['两队首即最优','买盘队首是最高买价，卖盘队首是最低价。维护好这个不变式，撮合就不用全场扫描。'],
    ['价差反映流动性','spread 越小市场越好。大额吃单会扫穿多个档位，推高价差——这就是滑点的来源。']
  ],
  note:'易错点：买卖方向比较符相反。买家用 ≥，卖家要 ≤。写反会导致撮合永远不成交或以错误价格成交。',
  check:'问自己：买一 1990、卖一 2010，spread 是多少？答：20。有订单在 2000 挂买，能吃掉卖一吗？不能。'
},
{
  id:'m5', phase:'阶段二 · 撮合逻辑', title:'撮合循环与成交', file:'Matching.sol',
  goal:'写核心撮合循环：连续吃掉对手盘，直到订单填完或价格不再交叉。',
  code:`function _match(Types.Order storage taker) internal {
    uint256 remaining = taker.amount - taker.filled;

    while (remaining > 0) {
        uint256 makerPrice = taker.side == Types.Side.Buy ? bestAsk() : bestBid();
        if (makerPrice == 0 || !_crosses(taker, makerPrice)) break;

        uint256[] storage queue = taker.side == Types.Side.Buy
            ? askLevels[makerPrice] : bidLevels[makerPrice];
        if (queue.length == 0) { _removeBestPrice(taker.side); continue; }

        uint256 makerId = queue[0];
        Types.Order storage maker = orders[makerId];
        uint256 available = maker.amount - maker.filled;
        uint256 traded = remaining < available ? remaining : available;

        maker.filled += traded;
        taker.filled += traded;
        remaining -= traded;
        _emitTrade(taker, maker, makerPrice, traded);

        if (maker.filled == maker.amount) {
            maker.state = Types.State.Filled;
            _popQueue(queue);
        } else {
            maker.state = Types.State.Partial;   // 部分成交，留在队首
        }
    }
    taker.state = taker.filled == taker.amount ? Types.State.Filled : Types.State.Partial;
}`,
  points:[
    ['循环终止条件','要么自己填完（remaining=0），要么价格不再交叉（break）。两个条件缺一不可。'],
    ['部分成交留在队首','maker 没吃完就还在原档位队首，下一轮继续吃它——保证时间优先不被破坏。'],
    ['成交价取 maker 价','标准做法是 taker 吃 maker 的挂单价。这叫"价格由挂单方决定"，避免 taker 自报成交价。']
  ],
  note:'易错点：queue 头元素的 maker 可能已被撤单（state=Cancelled）。撮合前要检查状态，跳过无效订单，否则会吃鬼单。',
  check:'问自己：为什么 maker 吃完后要 pop 队列？答：否则队首一直是已成交订单，撮合会卡死在同一笔上。'
},
{
  id:'m6', phase:'阶段二 · 撮合逻辑', title:'部分成交与订单状态机', file:'Matching.sol',
  goal:'订单不会总能一次成交完。把部分成交、撤单、状态迁移的边界处理干净。',
  code:`function cancelOrder(uint256 orderId) external {
    Types.Order storage o = orders[orderId];
    require(o.owner == msg.sender, "not owner");
    require(o.state == Types.State.Open || o.state == Types.State.Partial, "not cancellable");

    uint256 remain = o.amount - o.filled;
    if (remain > 0) {
        uint256[] storage q = o.side == Types.Side.Buy
            ? bidLevels[o.price] : askLevels[o.price];
        _removeById(q, orderId);                 // 从档位队列摘除
        if (q.length == 0) _removePrice(o.side, o.price);
    }
    o.state = Types.State.Cancelled;
    emit OrderCancelled(orderId, remain);
}

function _removeById(uint256[] storage q, uint256 id) internal {
    for (uint256 i = 0; i < q.length; i++) {
        if (q[i] == id) {
            q[i] = q[q.length - 1];              // 用末尾元素填补
            q.pop();
            return;
        }
    }
}`,
  points:[
    ['只有 Open/Partial 可撤','已成交或已撤的订单不能再撤。状态机约束让边界清晰。'],
    ['撤单只退剩余量','已经成交的部分不退。remain = amount - filled 才是可撤数量。'],
    ['swap-pop 省 gas','用末尾元素填补被删位置再 pop，比整体搬家便宜。但会打乱队列顺序——所以只适用于撤单，撮合队列仍需保序。']
  ],
  note:'易错点：swap-pop 破坏时间顺序！如果撤单后用 swap-pop，剩余订单顺序就乱了。真实引擎用双向链表 O(1) 摘除且保序。',
  check:'问自己：撤单后档位空了要做什么？答：从 price 列表删除该价位，否则 bestBid/bestAsk 会指向一个空档位。'
},

/* ============ 阶段三：清算与结算 ============ */
{
  id:'m7', phase:'阶段三 · 清算与结算', title:'成交记录与事件', file:'Settlement.sol',
  goal:'每一笔成交都要留下可追溯的记录，它既是结算依据，也是前端 K 线的数据源。',
  code:`struct Trade {
    uint256 id;
    uint256 bidOrderId;      // 买方订单
    uint256 askOrderId;      // 卖方订单
    uint256 price;           // 成交价
    uint256 amount;          // 成交量
    uint256 timestamp;
}

Trade[] public trades;

function _emitTrade(
    Types.Order storage taker,
    Types.Order storage maker,
    uint256 price,
    uint256 amount
) internal {
    uint256 bidId = taker.side == Types.Side.Buy ? taker.id : maker.id;
    uint256 askId = taker.side == Types.Side.Buy ? maker.id : taker.id;

    trades.push(Trade(trades.length + 1, bidId, askId, price, amount, block.timestamp));
    emit TradeExecuted(trades.length, bidId, askId, price, amount);

    _settle(taker.owner, maker.owner, price, amount, taker.side);
}`,
  points:[
    ['统一记录格式','无论谁吃谁，Trade 都记 bidOrderId / askOrderId，前端不用区分方向。'],
    ['事件即数据源','K 线、深度图、成交流都从 TradeExecuted 事件重建。链上数组只做校验用。'],
    ['成交记录不可改','trade 一旦 push 就不改。撮合状态在 order 上更新，成交事实在 trade 上沉淀。']
  ],
  note:'易错点：trades 数组会无限增长，gas 和存储成本最终不可控。生产环境只发事件、不在链上存全部历史。',
  check:'问自己：为什么成交价记 maker 的挂单价？答：这是对挂单方的承诺——挂单时看到的价格，成交时不能变差。'
},
{
  id:'m8', phase:'阶段三 · 清算与结算', title:'资金结算与余额冻结', file:'Settlement.sol',
  goal:'撮合只改订单状态，真正的所有权转移在结算层。先把"钱"的账记对。',
  code:`mapping(address => uint256) public baseBalance;   // 计价资产（如 USDC）
mapping(address => uint256) public quoteBalance;     // 被交易资产（如 ETH）
mapping(address => uint256) public lockedBase;       // 买单冻结的资金
mapping(address => uint256) public lockedQuote;      // 卖单冻结的资产

function _lock(Types.Order storage o) internal {
    uint256 value = o.side == Types.Side.Buy ? o.price * o.amount / 1e18 : o.amount;
    if (o.side == Types.Side.Buy) {
        require(baseBalance[o.owner] >= lockedBase[o.owner] + value, "insufficient base");
        lockedBase[o.owner] += value;
    } else {
        require(quoteBalance[o.owner] >= lockedQuote[o.owner] + value, "insufficient quote");
        lockedQuote[o.owner] += value;
    }
}

function _settle(address buyer, address seller, uint256 price, uint256 amount, Types.Side takerSide) internal {
    uint256 cost = price * amount / 1e18;
    baseBalance[buyer]   -= cost;   lockedBase[buyer]   -= cost;
    quoteBalance[buyer]  += amount;
    baseBalance[seller]  += cost;
    quoteBalance[seller] -= amount; lockedQuote[seller] -= amount;
}`,
  points:[
    ['先冻结再撮合','挂单时锁定资金/资产，防止同一笔余额被多笔订单重复使用（double spend）。'],
    ['结算是原子操作','买卖双方的余额变动必须在同一笔交易内完成，要么全成要么全不成。'],
    ['locked 与 balance 分离','可用余额 = balance - locked。冻结只改 locked，不动 balance，查询逻辑简单。']
  ],
  note:'易错点：市价单没有固定价格，无法精确冻结。真实做法是冻结一个上限并事后退还差额，教学版先只支持限价单结算。',
  check:'问自己：为什么挂买单要冻结 price×amount 而不是成交价？答： worst case 是按挂单价全部成交，必须预留这么多。'
},
{
  id:'m9', phase:'阶段三 · 清算与结算', title:'自成交防护与最小订单', file:'Risk.sol',
  goal:'撮合引擎必须挡住几类典型滥用：自己吃自己、极小订单刷量、粉尘单污染订单簿。',
  code:`uint256 public minOrderValue = 10 * 1e18;   // 最小名义价值 10 单位

function _validate(Types.Order memory o) internal view {
    uint256 value = o.side == Types.Side.Buy ? o.price * o.amount / 1e18 : o.price * o.amount / 1e18;
    require(value >= minOrderValue, "below min order");
}

// 撮合时跳过自己挂的单
function _crosses(Types.Order memory taker, Types.Order memory maker) internal pure returns (bool) {
    if (taker.owner == maker.owner) return false;    // 禁止自成交
    if (taker.side == Types.Side.Buy) {
        return taker.price >= maker.price;
    }
    return taker.price <= maker.price;
}

function _findNextValidMaker(uint256[] storage queue) internal view returns (uint256) {
    for (uint256 i = 0; i < queue.length; i++) {
        if (orders[queue[i]].state == Types.State.Open ||
            orders[queue[i]].state == Types.State.Partial) return i;
    }
    return queue.length;   // 没有有效 maker
}`,
  points:[
    ['禁止自成交','自己和自己成交没有真实转移，常被用来刷量、操纵排名或骗取返佣。'],
    ['最小订单价值','粉尘单会让订单簿充斥无效档位，抬高 gas、干扰深度显示。设门槛过滤。'],
    ['跳过无效 maker','撮合循环里 maker 可能已撤单。先找下一个有效单，再决定成交——否则会卡在鬼单上。']
  ],
  note:'易错点：自成交判断不能只看 owner 地址——同一控制人用多个地址仍可对倒。生产环境需要更严格的身份体系。',
  check:'问自己：minOrderValue 定太高会怎样？答：小额用户被挡在门外，流动性下降。要在反滥用和可用性之间权衡。'
},

/* ============ 阶段四：高级与交付 ============ */
{
  id:'m10', phase:'阶段四 · 高级与交付', title:'Gas 优化与批量操作', file:'Optimization.sol',
  goal:'链上撮合的敌人是 gas。同样的逻辑，数据结构和循环写法不同，成本可能差十倍。',
  code:`// 1. 用 struct 打包，减少 SLOAD
struct PackedOrder {
    uint128 price;      // 两个 uint128 塞进一个 slot
    uint128 amount;
    address owner;      // 与 state/side 共享 slot
    uint8   side;
    uint8   state;
}

// 2. 批量撤单：一次交易撤销多笔，摊薄固定成本
function cancelMany(uint256[] calldata ids) external {
    for (uint256 i = 0; i < ids.length; i++) {
        Types.Order storage o = orders[ids[i]];
        if (o.owner != msg.sender) continue;       // 跳过而非 revert，保住整批
        if (o.state != Types.State.Open && o.state != Types.State.Partial) continue;
        _cancelUnsafe(o);
    }
}

// 3. 缓存storage到memory，避免循环内重复读取
function _batchMatch(uint256[] memory ids) internal {
    uint256 n = ids.length;
    for (uint256 i = 0; i < n; ++i) {              // ++i 比 i++ 省 gas
        _match(orders[ids[i]]);
    }
}`,
  points:[
    ['变量打包省 slot','uint128 + uint128 正好一个 slot，两次读取变一次。字段顺序影响存储布局。'],
    ['批量摊薄成本','每笔交易有固定开销。批量撤单/批量撮合把固定成本分摊到多笔操作上。'],
    ['缓存 + ++i','循环里把 length、数组引用缓存到 memory，避免重复 SLOAD；++i 比 i++ 略省。']
  ],
  note:'易错点：批量操作里不要用 require 校验每一项——一处失败会回滚整批。用 continue 跳过无效项更实用。',
  check:'问自己：为什么链上订单簿难做高频？答：每次撮合都是链上交易，受区块时间和 gas 限制。高频场景通常用链下撮合+链上结算。'
},
{
  id:'m11', phase:'阶段四 · 高级与交付', title:'防操纵与风控', file:'Risk.sol',
  goal:'撮合引擎直接掌握价格形成过程，是操纵者的重点目标。风控要写进撮合规则本身。',
  code:`// 1. 单笔涨跌幅限制（防插针）
uint256 public maxPriceMoveBps = 2000;   // 20%

function _checkPriceBand(uint256 newPrice, uint256 lastPrice) internal view {
    uint256 diff = newPrice > lastPrice ? newPrice - lastPrice : lastPrice - newPrice;
    require(diff * 10000 <= lastPrice * maxPriceMoveBps, "price band");
}

// 2. 冷却期：防止同地址高频撤单刷深度
mapping(address => uint256) public lastCancelTime;
uint256 public cancelCooldown = 1 seconds;

function _checkCooldown(address a) internal {
    require(block.timestamp >= lastCancelTime[a] + cancelCooldown, "cooldown");
    lastCancelTime[a] = block.timestamp;
}

// 3. 成交量异常监控（教学版用事件，生产接风控系统）
function _watchVolume(address a, uint256 amount) internal {
    if (amount > VOLUME_ALERT) emit SuspiciousActivity(a, amount, block.timestamp);
}`,
  points:[
    ['价格带限防插针','一笔吃单把价格瞬间拉偏叫插针。涨跌幅限制让单笔无法越界，压制操纵。'],
    ['撤单冷却防虚假深度','频繁挂撤制造假流动性诱导他人。冷却期抬高刷单成本。'],
    ['异常监控要可观测','不试图链上判断所有恶意行为，而是发事件让链下风控系统介入。']
  ],
  note:'易错点：价格带太紧会卡住正常行情。应按资产波动率动态调整，教学版用固定 20% 演示原理。',
  check:'问自己：为什么虚假深度是问题？答：交易者看到厚买盘才敢下单，结果挂单全是诱饵，一撤就穿。'
},
{
  id:'m12', phase:'阶段四 · 高级与交付', title:'部署与完整撮合引擎', file:'OrderBook.sol（完整）',
  goal:'把 11 步的片段拼成完整引擎，写测试，部署到测试网走通一笔真实成交。',
  code:`// 部署脚本 script/Deploy.s.sol
contract DeployScript is Script {
    function run() external {
        vm.startBroadcast();
        OrderBook book = new OrderBook();
        book.setMinOrderValue(10e18);
        book.setMaxPriceMoveBps(2000);
        vm.stopBroadcast();
        console2.log("OrderBook:", address(book));
    }
}

// 测试要点（Perpetual 同款结构）
//   testPlaceOrder      —— 挂单入簿，bestBid/bestAsk 正确
//   testMatchCrossed    —— 买价 ≥ 卖价时成交
//   testNoCrossNoMatch  —— 价格不交叉不成交
//   testPartialFill     —— 部分成交后状态与剩余量正确
//   testSelfTradeBlock  —— 自成交被拒绝
//   testCancelRemoves   —— 撤单后档位与余额恢复

// 完整引擎 = 订单结构(m1) + 订单簿(m2) + 挂单(m3) + 优先规则(m4)
//          + 撮合循环(m5) + 状态机(m6) + 成交记录(m7) + 结算(m8)
//          + 风控(m9,m11) + 优化(m10)`,
  points:[
    ['按依赖顺序拼装','订单结构 → 容器 → 挂单 → 优先规则 → 撮合 → 状态 → 结算 → 风控。顺序就是设计逻辑。'],
    ['先测成交再测撮合','testMatchCrossed 是最核心的一条。它过了，说明价格交叉判定和状态更新都对了。'],
    ['教学边界','这是教学实现：链上数组存储、简化的数据结构、固定风控参数。真实高频交易需链下撮合 + 链上结算。']
  ],
  note:'重要：本项目只用于理解订单簿撮合机制。省略了可枚举队列、动态价格带、链下引擎等生产组件，切勿直接用于真实资金。',
  check:'走完全程：从一笔订单到一个能撮合成交的引擎——你已经理解了交易所最核心的那颗心脏。'
}
];

global.MatchCourse={steps:STEPS};
})(window);
