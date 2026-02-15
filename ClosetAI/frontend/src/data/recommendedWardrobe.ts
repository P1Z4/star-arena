/**
 * 推荐衣橱 - 用户暂未拥有的单品，可出现在随机搭配中
 * 点击未拥有的单品时提供购物链接
 * 使用 Pexels 真实服装/配饰照片
 */

export interface RecommendedItem {
  id: string
  name: string
  category: string
  color?: string
  emoji: string
  /** 真实商品照片 URL */
  imageUrl?: string
  /** 淘宝搜索链接（真实可购） */
  taobaoSearch: string
  /** 京东搜索链接（真实可购） */
  jdSearch: string
}

function searchUrl(platform: 'taobao' | 'jd', keyword: string): string {
  const encoded = encodeURIComponent(keyword)
  if (platform === 'taobao') return `https://s.taobao.com/search?q=${encoded}`
  return `https://search.jd.com/Search?keyword=${encoded}`
}

/** Pexels 真实服装照片 - 每张图对应具体品类 */
const PEXELS = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=400`

const _item = (
  id: string,
  name: string,
  category: string,
  color: string,
  emoji: string,
  taobaoKw: string,
  pexelsId: number,
  jdKw?: string
): RecommendedItem => ({
  id,
  name,
  category,
  color,
  emoji,
  imageUrl: PEXELS(pexelsId),
  taobaoSearch: searchUrl('taobao', taobaoKw),
  jdSearch: searchUrl('jd', jdKw ?? taobaoKw),
})

/** 完整推荐池 - 刷新时随机抽取展示 */
export const RECOMMENDED_WARDROBE_POOL: RecommendedItem[] = [
  _item('rec-1', '条纹针织衫', '上衣', '黑白', '🧶', '条纹针织衫', 15104647),
  _item('rec-2', '高腰阔腿裤', '下装', '黑色', '👖', '高腰阔腿裤 女', 1598507),
  _item('rec-3', '小白鞋', '鞋', '白色', '👟', '小白鞋 百搭', 1598505),
  _item('rec-4', '皮质腰带', '配饰', '棕色', '✨', '女士皮质腰带', 1152070),
  _item('rec-5', '驼色大衣', '外套', '驼色', '🧥', '驼色大衣 女', 1865557),
  _item('rec-6', '法式衬衫', '上衣', '米白', '👕', '法式衬衫 女', 708440),
  _item('rec-7', 'A 字半身裙', '下装', '藏青', '👗', 'A字半身裙', 325876),
  _item('rec-8', '乐福鞋', '鞋', '黑色', '👞', '乐福鞋 女', 2673012),
  _item('rec-9', '针织开衫', '外套', '灰色', '🧶', '针织开衫 女', 2061826),
  _item('rec-10', '托特包', '配饰', '棕色', '👜', '托特包 女', 1153838),
  _item('rec-11', '运动卫衣', '上衣', '灰色', '👕', '运动卫衣 女', 1591047),
  _item('rec-12', '瑜伽裤', '下装', '黑色', '🩳', '瑜伽裤 女', 1552252),
  _item('rec-13', '亚麻西装', '外套', '米色', '👔', '亚麻西装', 715546),
  _item('rec-14', '碎花连衣裙', '下装', '浅粉', '👗', '碎花连衣裙', 1576759),
  _item('rec-15', '马丁靴', '鞋', '黑色', '👢', '马丁靴 女', 1619658),
  _item('rec-16', '丝巾', '配饰', '印花', '🧣', '女士丝巾', 1484811),
  _item('rec-17', 'Polo 衫', '上衣', '藏青', '👕', 'Polo衫 女', 1040945),
  _item('rec-18', '直筒牛仔裤', '下装', '蓝色', '👖', '直筒牛仔裤', 1598509),
  _item('rec-19', '雪地靴', '鞋', '棕色', '👢', '雪地靴', 2929992),
  _item('rec-20', '风衣', '外套', '卡其', '🧥', '风衣 女', 1040946),
  _item('rec-21', '链条包', '配饰', '黑色', '👜', '链条包 女', 1153837),
  _item('rec-22', 'T 恤', '上衣', '白色', '👕', '纯色T恤 女', 2061825),
  _item('rec-23', '百褶裙', '下装', '黑色', '👗', '百褶裙', 1576758),
  _item('rec-24', '帆布鞋', '鞋', '白色', '👟', '帆布鞋', 1598504),
]

/** 随机抽取 N 件推荐单品 */
export function sampleRecommended(count = 12): RecommendedItem[] {
  const shuffled = [...RECOMMENDED_WARDROBE_POOL].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

/** 兼容旧引用 */
export const RECOMMENDED_WARDROBE = RECOMMENDED_WARDROBE_POOL
