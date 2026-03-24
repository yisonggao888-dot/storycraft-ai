import { useState } from 'react'
import { Trophy, Loader2, Star, BookOpen, Zap, Users, Lightbulb } from 'lucide-react'
import axios from 'axios'

interface AnalysisResult {
  book_title: string
  overall_rating: number
  structure_template: {
    act1?: {
      chapters: string
      core_task: string
      key_hooks: string[]
      rhythm: string
    }
    act2?: {
      chapters: string
      core_task: string
      key_hooks: string[]
      rhythm: string
    }
    act3?: {
      chapters: string
      core_task: string
      key_hooks: string[]
      rhythm: string
    }
  }
  hook_points: Array<{
    chapter: string
    type: string
    technique: string
    effect: string
  }>
  rhythm_pattern: {
    cycle: string
    small_climax_every: string
    big_climax_every: string
    emotion_curve: string
  }
  character_archetypes: Array<{
    role: string
    name: string
    archetype: string
    traits: string
    growth_arc: string
  }>
  reusable_formula: string
  created_at: string
}

const genres = [
  { id: 'xuanhuan', name: '玄幻修仙', template: '废柴逆袭流' },
  { id: 'dushi', name: '都市异能', template: '扮猪吃虎流' },
  { id: 'chuanyue', name: '穿越重生', template: '复仇虐渣流' },
  { id: 'yule', name: '娱乐圈', template: '顶流恋爱流' },
  { id: 'xitong', name: '系统快穿', template: '任务攻略流' },
  { id: 'xuanyi', name: '悬疑推理', template: '层层剥茧流' },
]

const platforms = [
  { id: 'fanqie', name: '番茄小说' },
  { id: 'qidian', name: '起点中文网' },
  { id: 'qimao', name: '七猫小说' },
]

export default function BestsellerAnalyzer() {
  const [formData, setFormData] = useState({
    book_title: '',
    author: '',
    genre: 'xuanhuan',
    platform: 'fanqie',
    core_plot: '',
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await axios.post('/api/bestseller/analyze', formData)
      setResult(response.data)
    } catch (err: any) {
      setError(err.response?.data?.detail || '分析失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const getRatingStars = (rating: number) => {
    return '★'.repeat(Math.floor(rating / 2)) + '☆'.repeat(5 - Math.floor(rating / 2))
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">爆款拆解</h2>
        <p className="text-gray-600">深度分析爆款作品，提炼可复用的创作套路</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-600" />
            作品信息
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                书名 *
              </label>
              <input
                type="text"
                value={formData.book_title}
                onChange={(e) => setFormData({ ...formData, book_title: e.target.value })}
                placeholder="输入要分析的爆款书名"
                className="input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                作者
              </label>
              <input
                type="text"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                placeholder="作者名（可选）"
                className="input"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  题材类型 *
                </label>
                <select
                  value={formData.genre}
                  onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                  className="select"
                >
                  {genres.map((genre) => (
                    <option key={genre.id} value={genre.id}>
                      {genre.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  发布平台 *
                </label>
                <select
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  className="select"
                >
                  {platforms.map((platform) => (
                    <option key={platform.id} value={platform.id}>
                      {platform.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                核心剧情 *
              </label>
              <textarea
                value={formData.core_plot}
                onChange={(e) => setFormData({ ...formData, core_plot: e.target.value })}
                placeholder="描述这部作品的核心剧情，包括：主角身份、金手指、主要冲突、故事走向等"
                rows={4}
                className="input resize-none"
                required
              />
            </div>

            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  分析中...
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4" />
                  开始拆解
                </>
              )}
            </button>
          </form>
        </div>

        {/* Result */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-secondary-600" />
            拆解报告
          </h3>

          {result ? (
            <div className="space-y-6 max-h-[700px] overflow-y-auto">
              {/* Header */}
              <div className="border-l-4 border-yellow-500 pl-4">
                <h4 className="font-bold text-xl text-gray-900">{result.book_title}</h4>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-yellow-600 text-lg">
                    {getRatingStars(result.overall_rating)} {result.overall_rating}/10
                  </span>
                </div>
              </div>

              {/* Structure Template */}
              {result.structure_template && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h5 className="font-semibold mb-3 flex items-center gap-2">
                    <BookOpen className="w-4 h-4" />
                    结构模板
                  </h5>
                  <div className="space-y-3">
                    {result.structure_template.act1 && (
                      <div className="border-l-2 border-blue-400 pl-3">
                        <p className="font-medium text-sm text-blue-700">
                          第一幕（{result.structure_template.act1.chapters}）
                        </p>
                        <p className="text-sm text-gray-600">{result.structure_template.act1.core_task}</p>
                        <p className="text-xs text-gray-500 mt-1">节奏：{result.structure_template.act1.rhythm}</p>
                      </div>
                    )}
                    {result.structure_template.act2 && (
                      <div className="border-l-2 border-purple-400 pl-3">
                        <p className="font-medium text-sm text-purple-700">
                          第二幕（{result.structure_template.act2.chapters}）
                        </p>
                        <p className="text-sm text-gray-600">{result.structure_template.act2.core_task}</p>
                        <p className="text-xs text-gray-500 mt-1">节奏：{result.structure_template.act2.rhythm}</p>
                      </div>
                    )}
                    {result.structure_template.act3 && (
                      <div className="border-l-2 border-red-400 pl-3">
                        <p className="font-medium text-sm text-red-700">
                          第三幕（{result.structure_template.act3.chapters}）
                        </p>
                        <p className="text-sm text-gray-600">{result.structure_template.act3.core_task}</p>
                        <p className="text-xs text-gray-500 mt-1">节奏：{result.structure_template.act3.rhythm}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Rhythm Pattern */}
              {result.rhythm_pattern && (
                <div className="bg-gradient-to-r from-orange-50 to-red-50 p-4 rounded-lg">
                  <h5 className="font-semibold mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    节奏模式
                  </h5>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-500">情绪循环：</span>
                      <span className="font-medium">{result.rhythm_pattern.cycle}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">小高潮：</span>
                      <span className="font-medium">{result.rhythm_pattern.small_climax_every}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">大高潮：</span>
                      <span className="font-medium">{result.rhythm_pattern.big_climax_every}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-500">情绪曲线：</span>
                      <span className="font-medium">{result.rhythm_pattern.emotion_curve}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Hook Points */}
              {result.hook_points && result.hook_points.length > 0 && (
                <div>
                  <h5 className="font-semibold mb-3">钩子设计</h5>
                  <div className="space-y-2">
                    {result.hook_points.slice(0, 5).map((hook, idx) => (
                      <div key={idx} className="bg-gray-50 p-3 rounded-lg text-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">
                            {hook.chapter}
                          </span>
                          <span className="font-medium">{hook.type}</span>
                        </div>
                        <p className="text-gray-600">{hook.technique}</p>
                        <p className="text-xs text-gray-500 mt-1">效果：{hook.effect}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Character Archetypes */}
              {result.character_archetypes && result.character_archetypes.length > 0 && (
                <div>
                  <h5 className="font-semibold mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    人设原型
                  </h5>
                  <div className="space-y-3">
                    {result.character_archetypes.map((char, idx) => (
                      <div key={idx} className="bg-gray-50 p-3 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            char.role === '主角' ? 'bg-primary-100 text-primary-700' :
                            char.role === '反派' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {char.role}
                          </span>
                          <span className="font-medium">{char.name}</span>
                        </div>
                        <p className="text-sm text-secondary-600 font-medium">{char.archetype}</p>
                        <p className="text-sm text-gray-600">{char.traits}</p>
                        <p className="text-xs text-gray-500 mt-1">成长：{char.growth_arc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reusable Formula */}
              {result.reusable_formula && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-lg border border-green-200">
                  <h5 className="font-semibold mb-2 flex items-center gap-2 text-green-800">
                    <Star className="w-4 h-4" />
                    可复用公式
                  </h5>
                  <div className="text-sm text-green-900 whitespace-pre-wrap leading-relaxed">
                    {result.reusable_formula}
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-400 text-center">
                分析时间：{new Date(result.created_at).toLocaleString()}
              </p>
            </div>
          ) : (
            <div className="text-center text-gray-400 py-16">
              <Trophy className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>填写左侧表单，输入爆款书名</p>
              <p className="text-sm mt-2">AI将深度拆解其成功套路</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
