/* 永续合约实战主线 · 课程数据
 * 每一步的 code 是本步新增/修改的核心片段；最后一步给出完整合约。
 * 纯教学，不接真实资金、无真实交易入口。
 */
(function(global){
'use strict';

var STEPS=[
/* ============ 阶段一：合约骨架 ============ */
{
  id:'p1', phase:'阶段一 · 合约骨架', title:'项目结构与接口定义', file:'IPerpetual.sol',
  goal:'先把"这个合约要提供什么能力"定清楚，再动手写实现。接口是契约，实现是承诺。',
  code:`// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @title 永续合约接口
/// @notice 教学实现，仅用于理解机制
interface IPerpetual {
    enum Side { Long, Short }

    struct Position {
        uint256 size;        // 名义仓位价值（计价单位）
        uint256 collateral;  // 抵押品数量
        uint256 entryPrice;  // 开仓均价
        int256  lastFunding; // 上次结算累计费率
        Side    side;        // 多 / 空
    }

    function openPosition(uint256 collateral, uint256 leverage, Side side) external;
    function closePosition() external;
    function settleFunding(address account) external;
    function liquidate(address account) external;
    function getPosition(address account) external view returns (Position memory);
}`,
  points:[
    ['先定接口再写实现','接口规定了外部能调用什么。先把它写清楚，实现时就不会跑偏，也方便单独测试。'],
    ['Position 存什么','size 是名义价值，collateral 是保证金，entryPrice 用于算盈亏，lastFunding 用于算资金费结算差额。'],
    ['为什么用 uint256','金额一律用整数放大（如 1e18 表示 1），绝不用浮点——链上没有浮点，精度丢失会致命。']
  ],
  note:'易错点：struct 里的 lastFunding 用 int256，因为资金费率可以是负数（多付空 or 空付多）。',
  check:'问自己：为什么 collateral 和 size 要分开存？答：杠杆 = size / collateral，两者分开才能算保证金率和清算价。'
},
{
  id:'p2', phase:'阶段一 · 合约骨架', title:'状态变量与核心常量', file:'Perpetual.sol',
  goal:'实现合约的骨架：拥有的状态、可调参数、以及谁来管理这些参数。',
  code:`contract Perpetual is IPerpetual, Ownable, ReentrancyGuard, Pausable {
    IERC20 public immutable collateralToken;
    AggregatorV3Interface public immutable priceFeed;

    // 账户 => 仓位
    mapping(address => Position) public positions;

    // 风控参数（基点：10000 = 100%）
    uint256 public maintenanceMarginBps = 500;   // 维持保证金率 5%
    uint256 public maxLeverage = 20;             // 最大 20 倍
    uint256 public liquidationBonusBps = 300;    // 清算人奖励 3%

    // 资金费
    int256  public cumulativeFunding;            // 全局累计费率
    uint256 public lastFundingTime;
    uint256 public fundingInterval = 8 hours;

    // 保险基金
    uint256 public insuranceFund;

    event PositionOpened(address indexed account, uint256 size, uint256 collateral, Side side);
    event PositionClosed(address indexed account, uint256 pnl);
    event Liquidated(address indexed account, address indexed liquidator, uint256 penalty);
}`,
  points:[
    ['参数用基点表示','5% 写成 500 bps，避免小数。所有费率、比例统一用 bps，计算时除以 10000。'],
    ['immutable 省 gas','collateralToken 和 priceFeed 部署后不变，声明为 immutable，读取比 storage 便宜。'],
    ['事件是链上日志','前端靠事件同步状态。每个关键动作都要发事件，否则外部系统无法感知。']
  ],
  note:'易错点：maxLeverage 是 20 而不是 20e18——它是倍数不是金额，不要和金额混用精度。',
  check:'问自己：cumulativeFunding 为什么是全局的？答：所有多头/空头共享一条累计费率曲线，个人按进场时的差值结算。'
},
{
  id:'p3', phase:'阶段一 · 合约骨架', title:'开仓：保证金与杠杆', file:'Perpetual.sol',
  goal:'写第一个真正改变状态的函数：入金、检查杠杆、记录仓位。',
  code:`function openPosition(uint256 collateral, uint256 leverage, Side side)
    external override nonReentrant whenNotPaused
{
    require(collateral > 0, "zero collateral");
    require(leverage >= 1 && leverage <= maxLeverage, "bad leverage");

    uint256 price = _getMarkPrice();
    uint256 size = collateral * leverage;                 // 名义价值
    uint256 fee = size * FEE_BPS / 10000;                 // 开仓手续费
    uint256 netCollateral = collateral - fee;

    Position storage pos = positions[msg.sender];
    require(pos.size == 0, "position exists");            // 简化：一人一仓

    require(collateralToken.transferFrom(msg.sender, address(this), collateral), "transfer failed");

    pos.size = size;
    pos.collateral = netCollateral;
    pos.entryPrice = price;
    pos.lastFunding = cumulativeFunding;                  // 记录进场时的累计费率
    pos.side = side;

    emit PositionOpened(msg.sender, size, netCollateral, side);
}`,
  points:[
    ['保证金 · 杠杆 = 名义仓位','投 100、开 5 倍，仓位就是 500。价格动 1%，盈亏约等于 5%。'],
    ['先扣手续费再记账','手续费从抵押品里扣，所以实际保证金小于入金。 asymmetry 会在盈亏计算里体现。'],
    ['记录 lastFunding','开仓时把全局累计费率快照存进仓位，之后结算时只算增量，避免重复计费。']
  ],
  note:'易错点：checks-effects-interactions 顺序——先检查、再改状态、最后转账。这里转账在状态更新之后，仍然安全因为 nonReentrant 保护。',
  check:'问自己：为什么不允许加仓？答：教学版简化为一人一仓，避免处理均价合并的复杂度。真实协议支持加仓。'
},

/* ============ 阶段二：定价机制 ============ */
{
  id:'p4', phase:'阶段二 · 定价机制', title:'接入预言机读取价格', file:'Oracle.sol',
  goal:'合约自己不知道价格。要外部喂价，就必须处理"价格过期"和"恶意喂价"两种风险。',
  code:`function _getMarkPrice() internal view returns (uint256) {
    (, int256 answer, , uint256 updatedAt, ) = priceFeed.latestRoundData();

    require(answer > 0, "invalid price");
    require(block.timestamp - updatedAt <= STALENESS, "stale price");

    uint8 decimals = priceFeed.decimals();
    return uint256(answer) * (1e18 / (10 ** decimals));   // 统一到 18 位
}

// 双预言机中位数：单点故障防护
function _getRobustPrice() internal view returns (uint256) {
    uint256 a = _readFeed(feedA);
    uint256 b = _readFeed(feedB);
    uint256 diff = a > b ? a - b : b - a;
    require(diff * 10000 <= a * DEVIATION_BPS, "feed divergence");
    return (a + b) / 2;
}`,
  points:[
    ['必须查更新时间','不问 updatedAt 就等于接受旧价格。市场剧烈波动时旧价格 = 免费套利窗口。'],
    ['统一精度','Chainlink 各Feed精度不同（8位/18位），读进来先换算到 18 位，否则金额会差几个数量级。'],
    ['双源比对','两个预言机偏差过大就拒绝出价，防止单一数据源被操纵。']
  ],
  note:'易错点：latestRoundData 返回 5 个值，roundId/answeredInRound 也要在严谨场景检查，教学版先省略。',
  check:'问自己：如果价格 10 分钟没更新，还能开仓吗？答：不能。STALENESS 检查就是为了挡掉这种情况。'
},
{
  id:'p5', phase:'阶段二 · 定价机制', title:'标记价与 TWAP 平滑', file:'Oracle.sol',
  goal:'标记价不是最新成交价，而是被平滑过的价格——它决定保证金和清算，必须抗操纵。',
  code:`struct PriceSnapshot {
    uint256 price;
    uint256 timestamp;
}
PriceSnapshot[] public history;

// 30 分钟时间加权平均价
function getTWAP(uint256 window) internal view returns (uint256) {
    uint256 nowTs = block.timestamp;
    uint256 sum, weightSum;
    uint256 prevTs = nowTs - window;
    uint256 prevPrice = _getMarkPrice();

    for (uint256 i = history.length; i > 0; i--) {
        PriceSnapshot memory s = history[i - 1];
        if (s.timestamp < nowTs - window) break;
        sum += prevPrice * (s.timestamp - prevTs);
        weightSum += s.timestamp - prevTs;
        prevPrice = s.price;
        prevTs = s.timestamp;
    }
    sum += prevPrice * (nowTs - prevTs);
    weightSum += nowTs - prevTs;
    return sum / weightSum;
}

function _snapshot() internal {
    history.push(PriceSnapshot(_getMarkPrice(), block.timestamp));
}`,
  points:[
    ['为什么用 TWAP','最新价一秒就能被资金砸偏，但 30 分钟均价很难操纵。清算这种高危动作必须基于难操纵的价格。'],
    ['指数价 vs 标记价','指数价是多家交易所现货加权；标记价 = 指数价 + 资金费影响，是保证金计算的实际依据。'],
    ['数组会无限增长','教学版用数组演示原理；生产环境要用环形缓冲或只保留窗口内数据，否则 gas 会爆炸。']
  ],
  note:'易错点：TWAP 循环gas随快照数量增长。真实协议用限长数组+定时快照，绝不在一次调用里遍历几千条。',
  check:'问自己：为什么清算不用最新成交价？答：操纵最新价 → 触发无辜仓位清算 → 套利。TWAP 抬高了这个攻击成本。'
},
{
  id:'p6', phase:'阶段二 · 定价机制', title:'资金费率机制', file:'Funding.sol',
  goal:'永续合约没有到期日，靠资金费率让价格锚定现货：多空互相付费，偏离越大费率越高。',
  code:`// 每 8 小时结算一次；溢价高 → 多头付空头
function _updateFunding() internal {
    if (block.timestamp < lastFundingTime + fundingInterval) return;

    uint256 mark = _getMarkPrice();
    uint256 index = getTWAP(30 minutes);

    // 溢价率：mark 高于 index 时为正
    int256 premium = int256(mark) - int256(index);
    int256 rate = premium * 1e18 / int256(index);
    rate = _clamp(rate, -MAX_FUNDING, MAX_FUNDING);

    cumulativeFunding += rate;
    lastFundingTime = block.timestamp;
}

// 个人结算：只对上次结算后的增量付费
function settleFunding(address account) external {
    _updateFunding();
    Position storage pos = positions[account];
    int256 delta = cumulativeFunding - pos.lastFunding;
    uint256 payment = uint256(delta < 0 ? -delta : delta) * pos.size / 1e18;

    if (delta > 0 && pos.side == Side.Long) {
        pos.collateral -= payment;             // 多头付
    } else if (delta < 0 && pos.side == Side.Short) {
        pos.collateral -= payment;             // 空头付
    } else {
        insuranceFund += payment;              // 简化：对手方收益入基金
    }
    pos.lastFunding = cumulativeFunding;
}`,
  points:[
    ['费率是价差的放大器','mark > index 说明多头太拥挤，多头付费给空头，压制多头需求，价格回归。'],
    ['累计费率 + 个人快照','全局只存一条曲线，每人存进场点。结算时算差值，O(1) 完成，不需要遍历所有人。'],
    ['设置费率上限','极端行情下溢价可能失控，clip 到 ±MAX_FUNDING，防止一次结算就爆掉所有仓位。']
  ],
  note:'易错点：int256 与 uint256 不能直接运算，必须先转换并处理负数。这是 Solidity 最常见的编译错误来源。',
  check:'问自己：为什么资金费能让价格回归现货？答：偏离越大费率越高，持仓成本越高，交易者被迫平仓，价差收敛。'
},

/* ============ 阶段三：风控清算 ============ */
{
  id:'p7', phase:'阶段三 · 风控清算', title:'保证金率与健康度', file:'Risk.sol',
  goal:'清算的前提是能算出"这个仓位还安不安全"。核心指标是保证金率。',
  code:`// 保证金率 =  (抵押品 + 浮盈) / 名义仓位
function marginRatio(address account) public view returns (uint256) {
    Position memory pos = positions[account];
    if (pos.size == 0) return type(uint256).max;

    uint256 price = _getMarkPrice();
    int256 pnl = _unrealizedPnl(pos, price);
    int256 equity = int256(pos.collateral) + pnl;
    if (equity <= 0) return 0;

    return uint256(equity) * 10000 / pos.size;
}

function _unrealizedPnl(Position memory pos, uint256 price) internal pure returns (int256) {
    int256 diff = int256(price) - int256(pos.entryPrice);
    int256 pnl = diff * int256(pos.size) / int256(pos.entryPrice);
    return pos.side == Side.Long ? pnl : -pnl;
}

function isLiquidatable(address account) public view returns (bool) {
    return marginRatio(account) < maintenanceMarginBps;
}`,
  points:[
    ['保证金率低于维持线就危险','5% 维持线意味着亏到只剩 5% 保证金就会被清算，给协议留出平仓缓冲。'],
    ['浮盈要计入权益','保证金率分子是"保证金 + 未实现盈亏"，盈利仓位更安全，亏损仓位更危险。'],
    ['多头空头反向计算','价格涨对多头是盈利、对空头是亏损。_unrealizedPnl 用 side 决定符号。']
  ],
  note:'易错点：equity <= 0 时直接返回 0，不要返回负数——uint256 无法表达负数，否则会 revert。',
  check:'问自己：杠杆 20 倍时，价格反向动多少保证金率归零？答：约 5%，正好等于维持保证金率——所以高杠杆极易触发清算。'
},
{
  id:'p8', phase:'阶段三 · 风控清算', title:'清算引擎与部分减仓', file:'Liquidation.sol',
  goal:'仓位危险时，让清算人代还债务、拿走抵押品折扣作为奖励。这是协议的自我保护机制。',
  code:`function liquidate(address account) external nonReentrant whenNotPaused {
    _updateFunding();
    require(isLiquidatable(account), "not liquidatable");

    Position storage pos = positions[account];
    uint256 price = _getMarkPrice();
    uint256 penalty = pos.collateral * liquidationBonusBps / 10000;
    uint256 seized = pos.collateral - penalty;

    // 缺口：抵押品不足以覆盖亏损时，保险基金补
    int256 pnl = _unrealizedPnl(pos, price);
    int256 equity = int256(pos.collateral) + pnl;
    if (equity < 0) {
        uint256 deficit = uint256(-equity);
        if (deficit <= insuranceFund) insuranceFund -= deficit;
        else deficit = insuranceFund, insuranceFund = 0;   // 触发 ADL
    }

    // 清算人代偿债务，拿走剩余抵押品 + 奖励
    collateralToken.safeTransfer(msg.sender, seized + penalty);
    emit Liquidated(account, msg.sender, penalty);

    _closePosition(account);                               // 清空状态
}

function _closePosition(address account) internal {
    delete positions[account];
}`,
  points:[
    ['清算人是外部参与者','协议不自己兜底，而是奖励清算人来平掉危险仓位。奖励来自违规者的抵押品。'],
    ['保险基金吸收缺口','当亏损超过抵押品，钱不够赔，就从保险基金补——基金来自手续费和部分罚金。'],
    ['顺序依旧重要','先判定可清算、再算金额、最后转账并清空状态。清空状态必须在转账后，避免重入。']
  ],
  note:'易错点：deficit > insuranceFund 时说明基金穿底，要进入 ADL（自动减仓）——把盈利仓位强行削减来填补。',
  check:'问自己：清算奖励太高会怎样？答：清算人会主动制造波动抢跑清算，所以奖励要覆盖成本但不能过高。'
},
{
  id:'p9', phase:'阶段三 · 风控清算', title:'保险基金与 ADL 自动减仓', file:'ADL.sol',
  goal:'当保险基金也不够赔付时，最后一道防线：削减盈利仓位，让系统整体恢复平衡。',
  code:`// 自动减仓：按盈利比例削减对手盘
function autoDeleverage(uint256 deficit) internal {
    address[] memory winners = _getProfitPositions();     // 盈利仓位列表

    for (uint256 i = 0; i < winners.length && deficit > 0; i++) {
        address w = winners[i];
        Position storage pos = positions[w];
        uint256 pnl = uint256(_unrealizedPnl(pos, _getMarkPrice()));

        // 最多削掉这个盈利仓位的 50%
        uint256 cut = pnl / 2;
        if (cut > deficit) cut = deficit;

        pos.size -= cut * pos.size / pnl;                  // 按比例缩小仓位
        pos.collateral -= cut;
        deficit -= cut;

        emit PositionDeleveraged(w, cut);
    }
    require(deficit == 0, "ADL exhausted");
}

function _getProfitPositions() internal view returns (address[] memory) {
    // 教学版省略：真实实现需要维护可枚举的仓位列表
    revert("implement enumeration");
}`,
  points:[
    ['ADL 是最后手段','只有在保险基金穿底时才启动。它牺牲盈利者的部分收益，换取系统不破产。'],
    ['按盈利比例削减','削谁、削多少要有公平规则，通常按盈利比例，避免随意针对某一账户。'],
    ['可枚举仓位列表是前提','要遍历所有盈利仓位，就必须维护一个可枚举集合——这是工程上最容易被忽略的基础设施。']
  ],
  note:'易错点：ADL 顺序如果可被矿工操纵，就会变成攻击面。生产环境常按仓位大小或时间排序并加入随机性。',
  check:'问自己：为什么 ADL 只削盈利仓位？答：亏损仓位已经在爆仓，削它无助于弥补缺口；只有盈利仓位有可提取的价值。'
},

/* ============ 阶段四：安全与交付 ============ */
{
  id:'p10', phase:'阶段四 · 安全与交付', title:'安全加固', file:'Security.sol',
  goal:'资金合约最怕两类问题：重入攻击和权限失控。把这两道锁焊死。',
  code:`contract Perpetual is IPerpetual, Ownable, ReentrancyGuard, Pausable {
    // 1. 所有外部资金操作加 nonReentrant
    function openPosition(...) external override nonReentrant whenNotPaused { ... }
    function closePosition() external override nonReentrant { ... }
    function liquidate(address a) external override nonReentrant whenNotPaused { ... }

    // 2. 参数修改只有 owner 能调用，且设上限
    function setMaintenanceMargin(uint256 bps) external onlyOwner {
        require(bps >= 300 && bps <= 2000, "out of range");
        maintenanceMarginBps = bps;
    }

    // 3. 紧急暂停
    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    // 4. 提取保险基金需多签（教学版用 owner 演示）
    function withdrawInsurance(uint256 amount) external onlyOwner {
        require(amount <= insuranceFund, "insufficient");
        insuranceFund -= amount;
        collateralToken.safeTransfer(msg.sender, amount);
    }
}`,
  points:[
    ['重入锁保护所有资金函数','不只 transfer 的函数要加，任何会改变余额的函数都要加——攻击路径常常是间接的。'],
    ['参数也要有边界','owner 也不能把维持保证金设成 0 或 10000。约束参数就是约束权力。'],
    ['暂停开关是逃生通道','发现漏洞时先 pause 止损，再修复升级。没有暂停开关的合约等于没有刹车。']
  ],
  note:'易错点：onlyOwner 不等于安全——owner 私钥泄露一样致命。生产环境用多签（Gnosis Safe）+ 时间锁。',
  check:'问自己：为什么 withdrawInsurance 也要 nonReentrant？答：涉及外部转账的函数都可能是重入入口，宁可多加。'
},
{
  id:'p11', phase:'阶段四 · 安全与交付', title:'用 Foundry 写测试', file:'Perpetual.t.sol',
  goal:'没测试的资金合约不能上线。至少覆盖正常路径、边界条件和攻击场景。',
  code:`// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "forge-std/Test.sol";
import "../src/Perpetual.sol";

contract PerpetualTest is Test {
    Perpetual perp;
    MockERC20 token;
    MockV3Aggregator feed;

    function setUp() public {
        token = new MockERC20();
        feed = new MockV3Aggregator(18, 2000e18);
        perp = new Perpetual(address(token), address(feed));
        token.mint(address(this), 100_000e18);
        token.approve(address(perp), type(uint256).max);
    }

    function testOpenPosition() public {
        perp.openPosition(1000e18, 5, IPerpetual.Side.Long);
        (uint256 size, uint256 col,,,) = perp.positions(address(this));
        assertEq(size, 5000e18);
        assertTrue(col > 0);
    }

    function testCannotExceedMaxLeverage() public {
        vm.expectRevert("bad leverage");
        perp.openPosition(1000e18, 50, IPerpetual.Side.Long);
    }

    function testLiquidationOnPriceDrop() public {
        perp.openPosition(1000e18, 20, IPerpetual.Side.Long);
        feed.updateAnswer(1500e18);                        // 跌 25%
        assertTrue(perp.isLiquidatable(address(this)));
    }

    function testReentrancyBlocked() public {
        // 用恶意合约尝试重入 openPosition，应被 nonReentrant 拦截
    }
}`,
  points:[
    ['先跑通正常路径','testOpenPosition 验证最核心的"开仓成功且状态正确"。这一步不过，别的都别谈。'],
    ['必须测 revert','vm.expectRevert 验证非法参数被拒绝。只测成功路径的合约，上线后全是漏洞。'],
    ['模拟极端行情','手动改预言机价格，验证清算触发。这是资金合约最重要的测试场景。']
  ],
  note:'易错点：测试也要测"不该发生的事"——超杠杆、重入、价格操纵。只测 happy path 等于没测。',
  check:'问自己：为什么用 Mock 预言机而不是真实 Chainlink？答：测试要可重复、可控价格。真实喂价无法精确触发边界。'
},
{
  id:'p12', phase:'阶段四 · 安全与交付', title:'部署与完整合约', file:'Perpetual.sol（完整）',
  goal:'把前面所有片段拼成一个完整可部署的合约，并用 Foundry 脚本上线测试网。',
  code:`// 部署脚本 script/Deploy.s.sol
contract DeployScript is Script {
    function run() external {
        vm.startBroadcast();
        MockV3Aggregator feed = new MockV3Aggregator(18, 2000e18);
        MockERC20 token = new MockERC20();
        Perpetual perp = new Perpetual(address(token), address(feed));
        perp.setMaintenanceMargin(500);
        perp.setMaxLeverage(20);
        vm.stopBroadcast();

        console2.log("Perpetual:", address(perp));
    }
}

// 部署命令
//   forge build
//   forge test -vvv
//   forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC --broadcast

// 完整合约 = 接口(p1) + 状态(p2) + 开仓(p3) + 预言机(p4,p5)
//          + 资金费(p6) + 风控清算(p7,p8) + ADL(p9) + 安全(p10)`,
  points:[
    ['按顺序拼装','前面 11 步的片段不是孤立的，它们按依赖顺序组合成这一个合约。理解顺序 = 理解设计。'],
    ['先本地测试网跑通','forge test 全绿 → 部署到 Sepolia → 用测试币走一遍完整流程，再考虑别的。'],
    ['教学边界','这个项目只用于理解机制和练习工程方法。真实交易、真实资金、收益承诺都不在本项目范围内。']
  ],
  note:'重要：这是教学实现，省略了可枚举仓位、升级代理、多签治理等生产必需组件。切勿直接用于真实资金。',
  check:'恭喜走完主线。回头看：从接口定义到清算 ADL，你其实搭出了一个最小可用的永续合约系统。'
}
];

global.PerpsCourse={steps:STEPS};
})(window);
