import { useState, useEffect } from 'react'
import { Users, Plus, Trash2, UserCircle } from 'lucide-react'
import axios from 'axios'

interface Character {
  name: string
  role_type: 'protagonist' | 'antagonist' | 'supporting'
  gender: 'male' | 'female' | 'other'
  age?: number
  appearance?: string
  personality?: string
  background?: string
  motivation?: string
  arc?: string
}

export default function CharacterManager() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingCharacter] = useState<Character | null>(null)
  const [formData, setFormData] = useState<Partial<Character>>({
    name: '',
    role_type: 'supporting',
    gender: 'male',
    age: undefined,
    appearance: '',
    personality: '',
    background: '',
    motivation: '',
    arc: '',
  })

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      await axios.post('/api/characters', formData)
      setShowForm(false)
      setFormData({
        name: '',
        role_type: 'supporting',
        gender: 'male',
      })
      loadCharacters()
    } catch (err) {
      console.error('Failed to create character:', err)
    }
  }

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      protagonist: '主角',
      antagonist: '反派',
      supporting: '配角',
    }
    return labels[role] || role
  }

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      protagonist: 'bg-primary-100 text-primary-700',
      antagonist: 'bg-red-100 text-red-700',
      supporting: 'bg-gray-100 text-gray-700',
    }
    return colors[role] || 'bg-gray-100 text-gray-700'
  }

  const getGenderLabel = (gender: string) => {
    const labels: Record<string, string> = {
      male: '男',
      female: '女',
      other: '其他',
    }
    return labels[gender] || gender
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">人设管理</h2>
          <p className="text-gray-600">管理小说角色，确保人设一致性</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          新建角色
        </button>
      </div>

      {/* Character Form */}
      {showForm && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">{editingCharacter ? '编辑角色' : '新建角色'}</h3>
          
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">角色名 *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">角色定位 *</label>
              <select
                value={formData.role_type}
                onChange={(e) => setFormData({ ...formData, role_type: e.target.value as any })}
                className="select"
              >
                <option value="protagonist">主角</option>
                <option value="antagonist">反派</option>
                <option value="supporting">配角</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">性别</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                className="select"
              >
                <option value="male">男</option>
                <option value="female">女</option>
                <option value="other">其他</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">年龄</label>
              <input
                type="number"
                value={formData.age || ''}
                onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || undefined })}
                className="input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">外貌特征</label>
              <input
                type="text"
                value={formData.appearance}
                onChange={(e) => setFormData({ ...formData, appearance: e.target.value })}
                placeholder="如：黑发剑眉，身形挺拔，常穿青色长衫"
                className="input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">性格特征</label>
              <textarea
                value={formData.personality}
                onChange={(e) => setFormData({ ...formData, personality: e.target.value })}
                placeholder="描述角色的性格特点、口头禅、习惯性动作等"
                rows={2}
                className="input resize-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">背景经历</label>
              <textarea
                value={formData.background}
                onChange={(e) => setFormData({ ...formData, background: e.target.value })}
                placeholder="角色的成长经历、家庭背景、重要事件"
                rows={2}
                className="input resize-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">核心动机</label>
              <input
                type="text"
                value={formData.motivation}
                onChange={(e) => setFormData({ ...formData, motivation: e.target.value })}
                placeholder="角色在故事中最想要达成的目标"
                className="input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">成长弧线</label>
              <textarea
                value={formData.arc}
                onChange={(e) => setFormData({ ...formData, arc: e.target.value })}
                placeholder="描述角色在故事中的成长变化：初始状态 → 关键转折 → 最终状态"
                rows={2}
                className="input resize-none"
              />
            </div>

            <div className="md:col-span-2 flex gap-3">
              <button type="submit" className="btn-primary">
                保存角色
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Character List */}
      {characters.length === 0 ? (
        <div className="card text-center py-12">
          <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500">还没有创建角色</p>
          <p className="text-sm text-gray-400">点击"新建角色"开始添加</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {characters.map((char, index) => (
            <div key={index} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                    <UserCircle className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{char.name}</h3>
                    <div className="flex items-center gap-2 text-sm">
                      <span className={`px-2 py-0.5 rounded text-xs ${getRoleColor(char.role_type)}`}>
                        {getRoleLabel(char.role_type)}
                      </span>
                      <span className="text-gray-500">{getGenderLabel(char.gender)}</span>
                      {char.age && <span className="text-gray-500">{char.age}岁</span>}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {/* TODO: delete */}}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {char.appearance && (
                <div className="mb-2">
                  <p className="text-xs text-gray-500 mb-1">外貌</p>
                  <p className="text-sm text-gray-700">{char.appearance}</p>
                </div>
              )}

              {char.personality && (
                <div className="mb-2">
                  <p className="text-xs text-gray-500 mb-1">性格</p>
                  <p className="text-sm text-gray-700 line-clamp-2">{char.personality}</p>
                </div>
              )}

              {char.motivation && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">动机</p>
                  <p className="text-sm text-gray-700 line-clamp-2">{char.motivation}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
