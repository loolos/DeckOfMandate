import type { TutorialOverlayCustom } from "../../../components/LevelTutorialOverlay";

/**
 * 界面教程：只介绍各区域的用途，不涉及任何事件、剧情或后续回合的内容（避免剧透）。
 * 三关共用同一套区域 id（见各关 Game 组件里的 zh-tut-*）；当前关卡里不存在的区域会被自动跳过。
 */
const BASE: TutorialOverlayCustom = {
  copy: { title: "界面教程", skip: "跳过教程", back: "上一步", next: "下一步", done: "完成" },
  steps: [
    {
      targetId: "zh-tut-header",
      body: "顶部：回合、位分、每回合抓打数量。右侧可看规则、重开、回菜单。",
    },
    {
      targetId: "zh-tut-stats",
      body: "资源与牌堆：数值归零即失败。点牌堆可看内容，下一行是身上的状态。",
    },
    {
      targetId: "zh-tut-events",
      body: "本回合事件：用手牌应对，点卡片展开细读。",
    },
    {
      targetId: "zh-tut-hand",
      body: "手牌：双击打出，每回合数量有限。",
    },
    {
      targetId: "zh-tut-endturn",
      body: "出完牌点这里（或按空格）结束回合。",
    },
    {
      targetId: "zh-tut-log",
      body: "行动记录与存档码，可换设备接着玩。",
    },
  ],
};

/** 第一、二关的手牌里有【仪容整肃】，教程里建议玩家先双击试打一张；第三关没有这张牌，不提。 */
export function zhTutorial(stage: 1 | 2 | 3): TutorialOverlayCustom {
  if (stage === 3) return BASE;
  return {
    ...BASE,
    steps: BASE.steps.map((st) =>
      st.targetId === "zh-tut-hand" ? { ...st, body: `${st.body}先试试【仪容整肃】。` } : st,
    ),
  };
}

const KEY = "deck-of-mandate.zhenhuan.tutorialOnEntry.v1";

/** 默认开启：从未设置过时返回 true（第一次玩自动显示），看完一次后会写入 false。 */
export function readZhTutorialOnEntry(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === null ? true : raw === "1";
  } catch {
    return true;
  }
}

export function writeZhTutorialOnEntry(enabled: boolean): void {
  try {
    localStorage.setItem(KEY, enabled ? "1" : "0");
  } catch {
    /* ignore quota / privacy mode */
  }
}
