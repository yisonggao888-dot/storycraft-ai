import { useState, useEffect } from 'react'
import { ShieldCheck, Loader2, AlertTriangle, CheckCircle, AlertCircle, Users } from 'lucide-react'
import axios from 'axios'

interface Character {
  name: string
  role_type: 'protagonist' | 'antagonist' | 'supporting'
  personality?: string
  motivation?: string
  background?: string
}

interface ConsistencyIssue {
  character_name: string
  issue_type: '性格偏差' | '行为矛盾' | '能力超限' | '动机不明' | '关系混乱'
  severity: '轻微' | '中等' | '严重'
  description: string
  suggestion: string
  line_reference?: string
}

interface CheckResult {
  chapter_number: number
  overall_score: number
  issues: ConsistencyIssue[]
  summary: string
  checked_at: string
}

export default function ConsistencyChecker() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [selectedCharacters, setSelectedCharacters] = useState<string[]>([])
  const [chapterNumber, setChapterNumber] = useState(1)
  const [chapterContent, setChapterContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [error, setError] = useState('')

  // 加载角色列表
  useEffect(() => {
    loadCharacters()
  }, [])

  const loadCharacters = async () => {
    try {
      const response = await axios.get('/api/characters')
      setCharacters(response.data.characters)
    } catch (err) {
      console.error('Failed to load characters:', err)
    }
  }

  const handleCharacterToggle = (name: string) => {
    setSelectedCharacters(prev =>
      prev.includes(name)
        ? prev.filter(n => n !== name)
        : [...prev, name]
    )
  }

  const handleCheck = async () => {
    if (selectedCharacters.length === 0) {
      setError('请至少选择一个角色进行检测')
      return
    }
    if (!chapterContent.trim()) {
      setError('请输入章节内容')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await axios.post('/api/consistency/check', {
        chapter_content: chapterContent,
        chapter_number: chapterNumber,
        character_names: selectedCharacters,
      })
      setResult(response.data)
    } catch (err: any) {
      setError(err.response?.data?.detail || '检测失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const getSeverityColor = (severity: string) => {
    const colors = {
      '轻微': 'bg-yellow-100 text-yellow-700 border-yellow-200',
      '中等': 'bg-orange-100 text-orange-700 border-orange-200',
      '严重': 'bg-red-100 text-red-700 border-red-200',
    }
    return colors[severity as keyof typeof colors] || 'bg-gray-100 text-gray-700'
  }

  const getIssueTypeColor = (type: string) => {
    const colors = {
      '性格偏差': 'bg-purple-100 text-purple-700',
      '行为矛盾': 'bg-blue-100 text-blue-700',
      '能力超限': 'bg-red-100 text-red-700',
      '动机不明': 'bg-gray-100 text-gray-700',
      '关系混乱': 'bg-pink-100 text-pink-700',
    }
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-700'
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-50 border-green-200'
    if (score >= 60) return 'bg-yellow-50 border-yellow-200'
    return 'bg-red-50 border-red-200'
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">人设一致性检测</h2>
        <p className="text-gray-600">扫描章节内容，检测角色行为是否符合设定，防止OOC</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="space-y-6">
          {/* Character Selection */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary-600" />
              选择要检测的角色
            </h3>

            {characters.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>暂无角色，请先到"人设管理"创建角色</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {characters.map((char) => (
                  <button
                    key={char.name}
                    onClick={() => handleCharacterToggle(char.name)}
                    className={`p-3 rounded-lg border-2 text-left transition-all ${
                      selectedCharacters.includes(char.name)
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center ${
                          selectedCharacters.includes(char.name)
                            ? 'bg-primary-500 border-primary-500'
                            : 'border-gray-300'
                        }`}
                      >
                        {selectedCharacters.includes(char.name) && (
                          <CheckCircle className="w-3 h-3 text-white" />
                        )}
                      </div>
                      <span className="font-medium">{char.name}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 truncate">
                      {char.personality || '无性格描述'}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Chapter Input */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-secondary-600" />
              章节内容
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  章节号
                </label>
                <input
                  type="number"
                  min={1}
                  value={chapterNumber}
                  onChange={(e) => setChapterNumber(parseInt(e.target.value) || 1)}
                  className="input w-32"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  章节内容 *
                </label>
                <textarea
                  value={chapterContent}
                  onChange={(e) => setChapterContent(e.target.value)}
                  placeholder="粘贴你写的章节内容，AI将检测角色行为是否符合人设..."
                  rows={12}
                  className="input resize-none font-mono text-sm"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              <button
                onClick={handleCheck}
                disabled={loading || characters.length === 0}
                className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    检测中...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    开始检测
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            检测结果
          </h3>

          {result ? (
            <div className="space-y-6">
              {/* Overall Score */}
              <div className={`p-6 rounded-xl border-2 ${getScoreBg(result.overall_score)}`}>
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">人设一致性评分</p>
                  <p className={`text-5xl font-bold ${getScoreColor(result.overall_score)}`}>
                    {result.overall_score}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">满分100分</p>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-gray-700">{result.summary}</p>
              </div>

              {/* Issues List */}
              {result.issues.length > 0 ? (
                <div className="space-y-3">
                  <h4 className="font-semibold">
                    发现问题 ({result.issues.length}个)
                  </h4>
                  {result.issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className={`border rounded-lg p-4 ${getSeverityColor(issue.severity)}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{issue.character_name}</span>
                          <span className={`px-2 py-0.5 rounded text-xs ${getIssueTypeColor(issue.issue_type)}`}>
                            {issue.issue_type}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded text-xs border">
                          {issue.severity}
                        </span>
                      </div>

                      <p className="text-sm mb-2">{issue.description}</p>

                      {issue.line_reference && (
                        <div className="bg-white/50 p-2 rounded text-sm mb-2">
                          <span className="text-gray-500">原文：</span>
                          <span className="italic">"{issue.line_reference}"</span>
                        </div>
                      )}

                      <div className="flex items-start gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <span>{issue.suggestion}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-green-50 rounded-lg">
                  <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
                  <p className="text-green-700 font-medium">太棒了！未发现问题</p>
                  <p className="text-green-600 text-sm">角色行为与人设保持一致</p>
                </div>
              )}

              <p className="text-xs text-gray-400 text-center">
                检测时间：{new Date(result.checked_at).toLocaleString()}
              </p>
            </div>
          ) : (
            <div className="text-center text-gray-400 py-16">
              <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>选择角色并输入章节内容</p>
              <p className="text-sm mt-2">AI将帮你检测人设一致性</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
