import { useState } from 'react'
import { GitBranch, Loader2, Lightbulb, AlertTriangle } from 'lucide-react'
import axios from 'axios'

interface Branch {
  name: string
  summary: string
  emotion: string
  satisfaction: number
  style_tags: string[]
  risk: string
}

const genres = [
  { id: 'xuanhuan', name: '玄幻修仙' },
  { id: 'dushi', name: '都市异能' },
  { id: 'chuanyue', name: '穿越重生' },
  { id: 'yule', name: '娱乐圈' },
  { id: 'xitong', name: '系统快穿' },
  { id: 'xuanyi', name: '悬疑推理' },
]

export default function PlotSimulator() {
  const [formData, setFormData] = useState({
    current_plot: '',
    plot_point: '',
    genre: 'xuanhuan',
  })
  const [loading, setLoading] = useState(false)
  const [branches, setBranches] = useState<Branch[]>([])
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      const response = await axios.post('/api/plot/branches', formData)
      setBranches(response.data.branches)
    } catch (err: any) {
      setError(err.response?.data?.detail || '推演失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const getSatisfactionStars = (level: number) => {
    return '★'.repeat(level) + '☆'.repeat(5 - level)
  }

  const getEmotionColor = (emotion: string) => {
    const colors: Record<string, string> = {
      '压抑': 'bg-gray-100 text-gray-700',
      '释放': 'bg-green-100 text-green-700',
      '反转': 'bg-purple-100 text-purple-700',
      '爆发': 'bg-red-100 text-red-700',
    }
    return colors[emotion] || 'bg-blue-100 text-blue-700'
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">剧情推演</h2>
        <p className="text-gray-600">基于当前剧情，推演多种可能的发展方向，突破卡文</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Form */}
        <div className="lg:col-span-1">
          <div className="card sticky top-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-primary-600" />
              剧情输入
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  当前剧情 *
                </label>
                <textarea
                  value={formData.current_plot}
                  onChange={(e) => setFormData({ ...formData, current_plot: e.target.value })}
                  placeholder="描述当前剧情进展，如：主角刚发现自己是废柴体质，被家族弟子嘲笑..."
                  rows={4}
                  className="input resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  剧情节点 *
                </label>
                <input
                  type="text"
                  value={formData.plot_point}
                  onChange={(e) => setFormData({ ...formData, plot_point: e.target.value })}
                  placeholder="如：主角该如何反击？"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">题材类型</label>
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
                    推演中...
                  </>
                ) : (
                  <>
                    <Lightbulb className="w-4 h-4" />
                    生成剧情分支
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-2">
          {branches.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">推演结果</h3>
              
              {branches.map((branch, index) => (
                <div key={index} className="card border-l-4 border-l-primary-500">
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="font-bold text-lg text-gray-900">
                      {branch.name}
                    </h4>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs ${getEmotionColor(branch.emotion)}`}>
                        {branch.emotion}
                      </span>
                    </div>
                  </div>

                  <p className="text-gray-700 mb-4">{branch.summary}</p>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-yellow-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">爽感值</p>
                      <p className="text-yellow-600 font-medium">
                        {getSatisfactionStars(branch.satisfaction)}
                      </p>
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">风格标签</p>
                      <div className="flex flex-wrap gap-1">
                        {branch.style_tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {branch.risk && (
                    <div className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <p>{branch.risk}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="card text-center py-16">
              <GitBranch className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">填写左侧表单，点击"生成剧情分支"</p>
              <p className="text-sm text-gray-400 mt-2">AI将为你推演3种不同的剧情走向</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
