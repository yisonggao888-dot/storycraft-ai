import { useState } from 'react'
import { Loader2, BookOpen, MapPin, Users, Zap, Download, FileText } from 'lucide-react'
import axios from 'axios'

interface OutlineData {
  title: string
  world_setting: {
    time_background?: string
    power_system?: string
    factions?: string
  }
  characters: Array<{
    name: string
    role: string
    traits: string
    goal: string
  }>
  structure: {
    act1?: {
      name: string
      chapters: string
      key_points: string[]
    }
    act2?: {
      name: string
      chapters: string
      key_points: string[]
    }
    act3?: {
      name: string
      chapters: string
      key_points: string[]
    }
  }
  rhythm_table: Array<{
    chapters: string
    emotion: string
    action: string
    type: string
  }>
  generated_at: string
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
  { id: 'fanqie', name: '番茄小说', style: '快节奏、强爽点' },
  { id: 'qidian', name: '起点中文网', style: '世界观宏大' },
  { id: 'qimao', name: '七猫小说', style: '甜宠文为主' },
]

const wordCounts = [
  { id: '30w', name: '30万字（约150章）' },
  { id: '50w', name: '50万字（约250章）' },
  { id: '100w', name: '100万字（约500章）' },
]

export default function OutlineGenerator() {
  const [formData, setFormData] = useState({
    title: '',
    genre: 'xuanhuan',
    summary: '',
    platform: 'fanqie',
    word_count: '50w',
  })
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [outline, setOutline] = useState<OutlineData | null>(null)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      console.log('Sending request:', formData)
      // 尝试直接访问后端
      const response = await axios.post('http://localhost:8000/api/outline/generate', formData, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 120000  // 120秒超时，DeepSeek API响应较慢
      })
      console.log('Response:', response.data)
      setOutline(response.data)
    } catch (err: any) {
      console.error('Error:', err)
      console.error('Error response:', err.response)
      console.error('Error message:', err.message)
      setError(err.response?.data?.detail || err.message || '生成失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async (format: 'markdown' | 'word') => {
    if (!outline) return
    setExporting(true)

    try {
      const response = await axios.post('/api/export', {
        export_type: 'outline',
        data: outline,
        format: format,
        filename: outline.title || '大纲',
      }, {
        responseType: 'blob',
      })

      // 下载文件
      const blob = new Blob([response.data])
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${outline.title || '大纲'}.${format === 'markdown' ? 'md' : 'docx'}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export failed:', err)
      setError('导出失败，请重试')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">大纲生成器</h2>
        <p className="text-gray-600">基于网文黄金套路，一键生成符合平台风格的故事大纲</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-600" />
            作品设定
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                书名
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="请输入书名"
                className="input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                题材类型
              </label>
              <select
                value={formData.genre}
                onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                className="select"
              >
                {genres.map((genre) => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}（{genre.template}）
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                核心梗概
              </label>
              <textarea
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                placeholder="用100字以内描述你的故事核心"
                rows={3}
                className="input resize-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  目标平台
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  预计字数
                </label>
                <select
                  value={formData.word_count}
                  onChange={(e) => setFormData({ ...formData, word_count: e.target.value })}
                  className="select"
                >
                  {wordCounts.map((wc) => (
                    <option key={wc.id} value={wc.id}>
                      {wc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                {error}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    生成大纲
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    setError('')
                    const testData = {
                      genre: 'chuanyue',
                      title: '测试书',
                      summary: '测试描述',
                      platform: 'fanqie',
                      word_count: '30w'
                    }
                    console.log('Testing API with:', testData)
                    const response = await axios.post('http://localhost:8000/api/outline/generate', testData, {
                      headers: { 'Content-Type': 'application/json' },
                      timeout: 60000
                    })
                    console.log('Test success:', response.data)
                    setOutline(response.data)
                    alert('测试成功！查看控制台')
                  } catch (err: any) {
                    console.error('Test error:', err)
                    setError('测试失败: ' + (err.message || '未知错误'))
                  }
                }}
                className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                测试API
              </button>
            </div>
          </form>
        </div>

        {/* Result */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <MapPin className="w-5 h-5 text-secondary-600" />
              生成结果
            </h3>
            
            {outline && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('markdown')}
                  disabled={exporting}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  <FileText className="w-4 h-4" />
                  Markdown
                </button>
                <button
                  onClick={() => handleExport('word')}
                  disabled={exporting}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  Word
                </button>
              </div>
            )}
          </div>

          {outline ? (
            <div className="space-y-4 max-h-[600px] overflow-y-auto">
              <div className="border-l-4 border-primary-500 pl-4">
                <h4 className="font-bold text-xl text-gray-900">{outline.title}</h4>
                <p className="text-sm text-gray-500">
                  生成时间：{new Date(outline.generated_at).toLocaleString()}
                </p>
              </div>

              {outline.world_setting && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h5 className="font-semibold mb-2">世界观设定</h5>
                  <div className="space-y-1 text-sm">
                    {outline.world_setting.time_background && (
                      <p><span className="text-gray-600">时代背景：</span> {outline.world_setting.time_background}</p>
                    )}
                    {outline.world_setting.power_system && (
                      <p><span className="text-gray-600">力量体系：</span> {outline.world_setting.power_system}</p>
                    )}
                    {outline.world_setting.factions && (
                      <p><span className="text-gray-600">势力分布：</span> {outline.world_setting.factions}</p>
                    )}
                  </div>
                </div>
              )}

              {outline.characters && outline.characters.length > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h5 className="font-semibold mb-2 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    人物设定
                  </h5>
                  <div className="space-y-2">
                    {outline.characters.map((char, idx) => (
                      <div key={idx} className="text-sm border-b border-gray-200 pb-2 last:border-0">
                        <p className="font-medium">{char.name} <span className="text-gray-500">({char.role})</span></p>
                        <p className="text-gray-600">{char.traits}</p>
                        <p className="text-gray-500 text-xs">动机：{char.goal}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {outline.structure && (
                <div className="space-y-3">
                  <h5 className="font-semibold">三幕式结构</h5>
                  {Object.entries(outline.structure).map(([key, act]) => (
                    <div key={key} className="bg-gray-50 p-3 rounded-lg">
                      <p className="font-medium text-sm">{act.name}（{act.chapters}）</p>
                      <ul className="mt-2 space-y-1">
                        {act.key_points?.map((point, idx) => (
                          <li key={idx} className="text-sm text-gray-600 list-disc list-inside">
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {outline.rhythm_table && outline.rhythm_table.length > 0 && (
                <div>
                  <h5 className="font-semibold mb-2">爽点节奏表</h5>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-3 py-2 text-left">章节</th>
                          <th className="px-3 py-2 text-left">情绪</th>
                          <th className="px-3 py-2 text-left">动作</th>
                          <th className="px-3 py-2 text-left">类型</th>
                        </tr>
                      </thead>
                      <tbody>
                        {outline.rhythm_table.slice(0, 5).map((row, idx) => (
                          <tr key={idx} className="border-b">
                            <td className="px-3 py-2">{row.chapters}</td>
                            <td className="px-3 py-2">{row.emotion}</td>
                            <td className="px-3 py-2">{row.action}</td>
                            <td className="px-3 py-2">
                              <span className={`px-2 py-1 rounded text-xs ${
                                row.type.includes('高潮') 
                                  ? 'bg-red-100 text-red-700' 
                                  : 'bg-blue-100 text-blue-700'
                              }`}>
                                {row.type}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-12">
              <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>填写左侧表单，点击"生成大纲"</p>
              <p className="text-sm">AI将为你生成完整的故事架构</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
