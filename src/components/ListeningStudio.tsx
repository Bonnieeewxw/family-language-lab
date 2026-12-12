
import { useState } from 'react'
import { supabase } from '../lib/supabase'

type LanguageCode = 'en' | 'ja'

type Props = {
  profileId: string
  learnerName: string
  language: LanguageCode
  onBack: () => void
}

function splitIntoSentences(text: string): string[] {
  const normalized = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()

  const chars = Array.from(normalized)
  const sentences: string[] = []
  let current = ''

  const endMarks = new Set(['.', '?', '!', '。', '？', '！'])
  const closingMarks = new Set([
    '"', "'", '”', '’', '」', '』', '）', ')', '】', '》', '〉',
  ])

  for (let i = 0; i < chars.length; i++) {
    const char = chars[i]

    if (char === '\n') {
      if (current.trim()) {
        sentences.push(current.trim())
        current = ''
      }
      continue
    }

    current += char

    if (endMarks.has(char)) {
      // 避免把 3.14 这样的数字拆开
      if (
        char === '.' &&
        /\d/.test(chars[i - 1] ?? '') &&
        /\d/.test(chars[i + 1] ?? '')
      ) {
        continue
      }

      // 保留句末引号和括号
      while (
        i + 1 < chars.length &&
        closingMarks.has(chars[i + 1])
      ) {
        i++
        current += chars[i]
      }

      if (current.trim()) {
        sentences.push(current.trim())
      }

      current = ''
    }
  }

  if (current.trim()) {
    sentences.push(current.trim())
  }

  return sentences.filter(Boolean)
}

export default function ListeningStudio({
  profileId,
  learnerName,
  language,
  onBack,
}: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [importedSentences, setImportedSentences] = useState<string[]>([])
  const [importedTitle, setImportedTitle] = useState('')

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const selectedFile = event.target.files?.[0]

    setError('')
    setSuccess(false)
    setImportedSentences([])
    setFile(null)

    if (!selectedFile) return

    if (!selectedFile.name.toLowerCase().endsWith('.txt')) {
      setError('目前只支持 .txt 文件。')
      event.target.value = ''
      return
    }

    if (selectedFile.size === 0) {
      setError('文件内容为空，请选择其他文件。')
      event.target.value = ''
      return
    }

    if (selectedFile.size > 50 * 1024 * 1024) {
      setError('文件不能超过 50 MB。')
      event.target.value = ''
      return
    }

    try {
      const content = await selectedFile.text()
      const sentences = splitIntoSentences(content)

      if (sentences.length === 0) {
        setError('没有识别到有效文本，请检查文件内容。')
        event.target.value = ''
        return
      }

      setFile(selectedFile)
      setTitle(selectedFile.name.replace(/\.txt$/i, ''))
      setImportedSentences(sentences)
    } catch {
      setError('读取文件失败，请检查 TXT 文件编码。')
      event.target.value = ''
    }
  }

  const handleImport = async () => {
    if (!file || !title.trim() || importedSentences.length === 0) {
      setError('请先选择文件并填写材料标题。')
      return
    }

    setLoading(true)
    setError('')
    setSuccess(false)

    let storagePath = ''

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('登录状态已失效，请重新登录。')
      }

      const sourceId = crypto.randomUUID()

      storagePath = `${user.id}/${profileId}/${sourceId}/original/source.txt`

      // 先上传原始 TXT 文件
      const { error: uploadError } = await supabase.storage
        .from('learning-materials')
        .upload(storagePath, file, {
          contentType: 'text/plain',
          upsert: false,
        })

      if (uploadError) {
        throw new Error(`文件上传失败：${uploadError.message}`)
      }

      // 再通过数据库函数一次性保存材料、章节和句子
      const { error: saveError } = await supabase.rpc(
        'create_text_source',
        {
          p_source_id: sourceId,
          p_profile_id: profileId,
          p_language_code: language,
          p_title: title.trim(),
          p_content_text: await file.text(),
          p_storage_path: storagePath,
          p_file_size: file.size,
          p_segments: importedSentences.map((text) => ({ text })),
        },
      )

      if (saveError) {
        // 数据库保存失败时，尝试清理已上传文件
        const { error: cleanupError } = await supabase.storage
          .from('learning-materials')
          .remove([storagePath])

        if (cleanupError) {
          console.error('Storage cleanup failed:', cleanupError.message)
        }

        storagePath = ''
        throw new Error(`数据库保存失败：${saveError.message}`)
      }

      setSuccess(true)
      setImportedTitle(title.trim())
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '导入失败，请稍后重试。',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section style={{
      maxWidth: '900px',
      margin: '0 auto',
      padding: '36px 20px 60px',
    }}>
      <button onClick={onBack} style={buttonStyle}>
        ← Back to Dashboard
      </button>

      <p className="eyebrow" style={{ marginTop: '28px' }}>
        LISTENING STUDIO
      </p>

      <h1>Import Listening Material 🎧</h1>

      <p className="subtitle">
        为 {learnerName} 导入
        {language === 'en' ? ' English' : ' Japanese'} 学习材料。
      </p>

      <div style={cardStyle}>
        <h2>1. Choose a TXT file</h2>

        <input
          type="file"
          accept=".txt,text/plain"
          onChange={handleFileChange}
          disabled={loading}
        />

        {file && (
          <p style={{ color: '#64748b', fontSize: '13px' }}>
            {file.name} · {(file.size / 1024).toFixed(1)} KB
          </p>
        )}

        <h2 style={{ marginTop: '24px' }}>2. Material title</h2>

        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Enter a material title"
          disabled={loading}
          style={inputStyle}
        />

        <h2 style={{ marginTop: '24px' }}>3. Automatic sentence splitting</h2>

        {importedSentences.length > 0 ? (
          <>
            <p style={{ color: '#64748b', fontSize: '14px' }}>
              已识别 {importedSentences.length} 个句子。导入后将自动保存。
            </p>

            <div style={{
              maxHeight: '300px',
              overflowY: 'auto',
              background: '#f7f5fa',
              borderRadius: '12px',
              padding: '14px',
            }}>
              {importedSentences.slice(0, 20).map((sentence, index) => (
                <div
                  key={index}
                  style={{
                    padding: '10px 4px',
                    borderBottom: '1px solid #e5e1ed',
                    fontSize: '14px',
                  }}
                >
                  <span style={{ color: '#8a7bb5', marginRight: '10px' }}>
                    {index + 1}.
                  </span>
                  {sentence}
                </div>
              ))}

              {importedSentences.length > 20 && (
                <p style={{ color: '#777', fontSize: '13px' }}>
                  还有 {importedSentences.length - 20} 个句子未在此处展开。
                </p>
              )}
            </div>
          </>
        ) : (
          <p style={{ color: '#999', fontSize: '14px' }}>
            选择 TXT 文件后，这里会显示自动拆分结果。
          </p>
        )}

        {error && (
          <p style={{
            color: '#c0392b',
            background: '#fff0ef',
            padding: '12px',
            borderRadius: '8px',
          }}>
            {error}
          </p>
        )}

        {success && (
          <div style={{
            background: '#edf8f0',
            color: '#27633b',
            padding: '16px',
            borderRadius: '10px',
            marginTop: '18px',
          }}>
            <strong>导入成功！</strong>
            <p style={{ marginBottom: 0 }}>
              {importedTitle} · 已保存 {importedSentences.length} 个句子。
            </p>
          </div>
        )}

        <button
          onClick={handleImport}
          disabled={!file || !title.trim() || loading || success}
          style={{
            ...buttonStyle,
            width: '100%',
            marginTop: '24px',
            opacity: !file || !title.trim() || loading || success ? 0.5 : 1,
            cursor: !file || !title.trim() || loading || success
              ? 'not-allowed'
              : 'pointer',
          }}
        >
          {loading ? 'Importing...' : success ? 'Imported ✓' : 'Import Material'}
        </button>
      </div>
    </section>
  )
}

const cardStyle: React.CSSProperties = {
  background: 'var(--card-bg, #ffffff)',
  borderRadius: '18px',
  padding: '24px',
  marginTop: '24px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px',
  borderRadius: '9px',
  border: '1px solid #d8d4e2',
  marginTop: '10px',
  fontSize: '14px',
}

const buttonStyle: React.CSSProperties = {
  padding: '11px 18px',
  borderRadius: '10px',
  border: 'none',
  cursor: 'pointer',
  background: '#eeeaf7',
  color: '#625581',
  fontWeight: 600,
}
