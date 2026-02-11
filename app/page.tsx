'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Phone, PhoneOff, Mic, Loader2, Upload, Trash2, Download, Settings, Search, Menu, FileText, AlertCircle, X } from 'lucide-react'
import { uploadAndTrainDocument, getDocuments, deleteDocuments, SUPPORTED_FILE_TYPES } from '@/lib/ragKnowledgeBase'

// Theme colors - Heritage Premium
const THEME_VARS = {
  '--background': '35 29% 95%',
  '--foreground': '30 22% 14%',
  '--card': '35 29% 92%',
  '--card-foreground': '30 22% 14%',
  '--popover': '35 29% 92%',
  '--popover-foreground': '30 22% 14%',
  '--primary': '27 61% 26%',
  '--primary-foreground': '35 29% 98%',
  '--secondary': '35 20% 88%',
  '--secondary-foreground': '30 22% 18%',
  '--muted': '35 15% 85%',
  '--muted-foreground': '30 20% 45%',
  '--accent': '43 75% 38%',
  '--accent-foreground': '35 29% 98%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 98%',
  '--border': '27 61% 26%',
  '--input': '35 15% 75%',
  '--ring': '27 61% 26%',
  '--radius': '0.5rem',
} as React.CSSProperties

const VOICE_AGENT_ID = '698c1bcaf0549712e1216369'
const RAG_ID = '698c1bb4f37d9ff2403727de'

// Types
interface CallLog {
  id: string
  timestamp: string
  callerName: string
  callerPhone: string
  duration: number
  outcome: 'answered' | 'voicemail' | 'routed' | 'missed'
  transcript?: string
  audioUrl?: string
  message?: string
  status: 'new' | 'in-progress' | 'resolved'
  urgency: 'low' | 'medium' | 'high'
}

interface Document {
  id: string
  name: string
  uploadedAt: string
  size: number
}

interface VoiceSession {
  sessionId: string
  wsUrl: string
  sampleRate: number
}

// Mock data generator
function generateMockCalls(): CallLog[] {
  return [
    {
      id: '1',
      timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      callerName: 'Sarah Johnson',
      callerPhone: '+1 (555) 123-4567',
      duration: 145,
      outcome: 'answered',
      transcript: 'Customer called to inquire about business hours. Provided information from knowledge base. Customer satisfied.',
      message: 'Asking about holiday hours for Thanksgiving week',
      status: 'new',
      urgency: 'low',
    },
    {
      id: '2',
      timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      callerName: 'Michael Chen',
      callerPhone: '+1 (555) 234-5678',
      duration: 230,
      outcome: 'routed',
      transcript: 'Customer requested to speak with sales department. Transferred to extension 201.',
      message: 'Wants quote for enterprise package - transferred to sales',
      status: 'in-progress',
      urgency: 'high',
    },
    {
      id: '3',
      timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      callerName: 'Emily Roberts',
      callerPhone: '+1 (555) 345-6789',
      duration: 95,
      outcome: 'voicemail',
      transcript: 'Caller left message requesting callback about appointment scheduling.',
      message: 'Needs to reschedule next Tuesday appointment to Thursday',
      status: 'new',
      urgency: 'medium',
    },
    {
      id: '4',
      timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
      callerName: 'David Martinez',
      callerPhone: '+1 (555) 456-7890',
      duration: 310,
      outcome: 'answered',
      transcript: 'Customer inquiry about service pricing. Provided detailed information. Customer requested email follow-up.',
      message: 'Questions about premium service tier - sent pricing email',
      status: 'resolved',
      urgency: 'medium',
    },
    {
      id: '5',
      timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
      callerName: 'Unknown Caller',
      callerPhone: '+1 (555) 567-8901',
      duration: 0,
      outcome: 'missed',
      transcript: '',
      message: '',
      status: 'new',
      urgency: 'low',
    },
  ]
}

// Helper components
function StatCard({ title, value, subtitle, icon: Icon }: { title: string; value: string; subtitle: string; icon: any }) {
  return (
    <Card className="border-border/50">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground tracking-wide">{title}</p>
            <p className="text-3xl font-semibold text-foreground mt-2 font-serif">{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          </div>
          <div className="p-3 bg-primary/10 rounded-lg">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function CallLogRow({ call, onClick, isSelected }: { call: CallLog; onClick: () => void; isSelected: boolean }) {
  const outcomeColors = {
    answered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    voicemail: 'bg-blue-100 text-blue-800 border-blue-200',
    routed: 'bg-purple-100 text-purple-800 border-purple-200',
    missed: 'bg-red-100 text-red-800 border-red-200',
  }

  const statusColors = {
    new: 'bg-amber-100 text-amber-800 border-amber-200',
    'in-progress': 'bg-blue-100 text-blue-800 border-blue-200',
    resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  }

  const urgencyColors = {
    low: 'bg-gray-100 text-gray-700 border-gray-200',
    medium: 'bg-amber-100 text-amber-700 border-amber-200',
    high: 'bg-red-100 text-red-700 border-red-200',
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div
      onClick={onClick}
      className={`p-4 border-b border-border/30 hover:bg-muted/30 cursor-pointer transition-colors ${
        isSelected ? 'bg-muted/50' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <p className="font-medium text-foreground">{call.callerName}</p>
            <Badge variant="outline" className={`text-xs ${outcomeColors[call.outcome]}`}>
              {call.outcome}
            </Badge>
            {call.status !== 'resolved' && (
              <Badge variant="outline" className={`text-xs ${statusColors[call.status]}`}>
                {call.status}
              </Badge>
            )}
            {call.urgency !== 'low' && (
              <Badge variant="outline" className={`text-xs ${urgencyColors[call.urgency]}`}>
                {call.urgency}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{call.callerPhone}</p>
          {call.message && <p className="text-sm text-foreground mt-1 line-clamp-1">{call.message}</p>}
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">
            {new Date(call.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          {call.duration > 0 && <p className="text-xs text-muted-foreground mt-1">{formatDuration(call.duration)}</p>}
        </div>
      </div>
    </div>
  )
}

function CallDetailPanel({ call, onClose }: { call: CallLog; onClose: () => void }) {
  const [status, setStatus] = useState(call.status)

  const handleMarkResolved = () => {
    setStatus('resolved')
  }

  return (
    <div className="h-full flex flex-col bg-card">
      <div className="p-6 border-b border-border/30">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-semibold text-foreground font-serif">{call.callerName}</h3>
            <p className="text-sm text-muted-foreground mt-1">{call.callerPhone}</p>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="text-xs">
            {call.outcome}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {status}
          </Badge>
          {call.urgency !== 'low' && (
            <Badge variant="outline" className="text-xs">
              {call.urgency} priority
            </Badge>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="space-y-6">
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Call Time</Label>
            <p className="text-sm text-foreground mt-1">
              {new Date(call.timestamp).toLocaleString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>

          {call.duration > 0 && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Duration</Label>
              <p className="text-sm text-foreground mt-1">
                {Math.floor(call.duration / 60)}m {call.duration % 60}s
              </p>
            </div>
          )}

          {call.message && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Message Summary</Label>
              <p className="text-sm text-foreground mt-2 leading-relaxed">{call.message}</p>
            </div>
          )}

          {call.transcript && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Call Transcript</Label>
              <div className="mt-2 p-4 bg-background/50 rounded-lg border border-border/30">
                <p className="text-sm text-foreground leading-relaxed">{call.transcript}</p>
              </div>
            </div>
          )}

          {call.audioUrl && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground mb-2 block">Call Recording</Label>
              <div className="p-4 bg-background/50 rounded-lg border border-border/30">
                <audio controls className="w-full">
                  <source src={call.audioUrl} type="audio/mpeg" />
                  Your browser does not support audio playback.
                </audio>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-6 border-t border-border/30 space-y-3">
        <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90" onClick={handleMarkResolved}>
          Mark as Resolved
        </Button>
        <Button variant="outline" className="w-full">
          Schedule Callback
        </Button>
      </div>
    </div>
  )
}

function VoiceCallInterface() {
  const [isConnected, setIsConnected] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [transcript, setTranscript] = useState<string[]>([])
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState<string>('')
  const [sessionInfo, setSessionInfo] = useState<VoiceSession | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioQueueRef = useRef<AudioBuffer[]>([])
  const isPlayingRef = useRef(false)

  const startSession = async () => {
    try {
      setError('')
      const response = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!response.ok) {
        throw new Error('Failed to start voice session')
      }

      const data = await response.json()
      const sampleRate = data.audioConfig?.sampleRate ?? 24000

      setSessionInfo({
        sessionId: data.sessionId,
        wsUrl: data.wsUrl,
        sampleRate,
      })

      // Connect WebSocket
      const ws = new WebSocket(data.wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        setTranscript((prev) => [...prev, 'Connected to receptionist...'])
        startRecording(sampleRate)
      }

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data)

        if (msg.type === 'audio' && msg.audio) {
          playAudioChunk(msg.audio, sampleRate)
        } else if (msg.type === 'transcript' && msg.text) {
          setTranscript((prev) => [...prev, `Agent: ${msg.text}`])
        } else if (msg.type === 'thinking') {
          setThinking(true)
        } else if (msg.type === 'clear') {
          setThinking(false)
        } else if (msg.type === 'error') {
          setError(msg.message || 'Voice error occurred')
        }
      }

      ws.onerror = () => {
        setError('WebSocket connection error')
      }

      ws.onclose = () => {
        setIsConnected(false)
        stopRecording()
        setTranscript((prev) => [...prev, 'Call ended.'])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session')
    }
  }

  const startRecording = async (sampleRate: number) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const audioContext = new AudioContext({ sampleRate })
      audioContextRef.current = audioContext

      const source = audioContext.createMediaStreamSource(stream)
      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      processor.onaudioprocess = (e) => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return

        const inputData = e.inputBuffer.getChannelData(0)
        const pcm16 = new Int16Array(inputData.length)

        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]))
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
        }

        const base64 = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)))

        wsRef.current.send(
          JSON.stringify({
            type: 'audio',
            audio: base64,
            sampleRate,
          })
        )
      }

      source.connect(processor)
      processor.connect(audioContext.destination)
      setIsRecording(true)
    } catch (err) {
      setError('Microphone access denied')
    }
  }

  const playAudioChunk = async (base64Audio: string, sampleRate: number) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext({ sampleRate })
      }

      const binaryString = atob(base64Audio)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }

      const pcm16 = new Int16Array(bytes.buffer)
      const float32 = new Float32Array(pcm16.length)

      for (let i = 0; i < pcm16.length; i++) {
        float32[i] = pcm16[i] / (pcm16[i] < 0 ? 0x8000 : 0x7fff)
      }

      const audioBuffer = audioContextRef.current.createBuffer(1, float32.length, sampleRate)
      audioBuffer.getChannelData(0).set(float32)

      audioQueueRef.current.push(audioBuffer)

      if (!isPlayingRef.current) {
        playNextChunk()
      }
    } catch (err) {
      console.error('Audio playback error:', err)
    }
  }

  const playNextChunk = () => {
    if (audioQueueRef.current.length === 0) {
      isPlayingRef.current = false
      return
    }

    isPlayingRef.current = true
    const buffer = audioQueueRef.current.shift()!
    const source = audioContextRef.current!.createBufferSource()
    source.buffer = buffer
    source.connect(audioContextRef.current!.destination)
    source.onended = () => playNextChunk()
    source.start()
  }

  const stopRecording = () => {
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    setIsRecording(false)
  }

  const endCall = () => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    stopRecording()
    setIsConnected(false)
  }

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="font-serif">Test Voice Receptionist</CardTitle>
        <CardDescription>Make a test call to experience the AI receptionist</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-destructive mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          {!isConnected ? (
            <Button onClick={startSession} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Phone className="h-4 w-4 mr-2" />
              Start Test Call
            </Button>
          ) : (
            <Button onClick={endCall} variant="destructive">
              <PhoneOff className="h-4 w-4 mr-2" />
              End Call
            </Button>
          )}

          {isRecording && (
            <div className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-800 rounded-lg border border-red-200">
              <Mic className="h-4 w-4 animate-pulse" />
              <span className="text-sm font-medium">Recording</span>
            </div>
          )}

          {thinking && (
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-800 rounded-lg border border-blue-200">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm font-medium">Agent thinking...</span>
            </div>
          )}
        </div>

        {transcript.length > 0 && (
          <div className="mt-4">
            <Label className="text-sm font-medium text-muted-foreground mb-2 block">Live Transcript</Label>
            <ScrollArea className="h-[200px] p-4 bg-background/50 rounded-lg border border-border/30">
              <div className="space-y-2">
                {transcript.map((line, i) => (
                  <p key={i} className="text-sm text-foreground">
                    {line}
                  </p>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          This simulates an incoming call. The AI receptionist will greet you and handle your inquiry based on the
          knowledge base.
        </p>
      </CardContent>
    </Card>
  )
}

function KnowledgeBaseManager() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      const docs = await getDocuments(RAG_ID)
      if (Array.isArray(docs)) {
        setDocuments(
          docs.map((doc, idx) => ({
            id: String(idx),
            name: doc.name || doc.filename || 'Untitled',
            uploadedAt: doc.uploaded_at || new Date().toISOString(),
            size: doc.size || 0,
          }))
        )
      }
    } catch (err) {
      console.error('Failed to load documents:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setUploading(true)
      await uploadAndTrainDocument(RAG_ID, file)
      await loadDocuments()
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err) {
      console.error('Upload failed:', err)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (docName: string) => {
    try {
      await deleteDocuments(RAG_ID, [docName])
      await loadDocuments()
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="font-serif">Knowledge Base Documents</CardTitle>
        <CardDescription>Upload business information, FAQs, policies, and service details</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept={SUPPORTED_FILE_TYPES.join(',')}
            onChange={handleFileUpload}
            className="hidden"
            id="file-upload"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            variant="outline"
            className="w-full"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload Document
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground mt-2">
            Supported formats: PDF, DOCX, TXT (Max 10MB)
          </p>
        </div>

        <Separator />

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No documents uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 border border-border/30 rounded-lg hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{doc.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(doc.uploadedAt).toLocaleDateString()} · {formatFileSize(doc.size)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(doc.name)}
                  className="flex-shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [sampleDataEnabled, setSampleDataEnabled] = useState(false)
  const [callLogs, setCallLogs] = useState<CallLog[]>([])
  const [selectedCall, setSelectedCall] = useState<CallLog | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [outcomeFilter, setOutcomeFilter] = useState<string>('all')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [callModalOpen, setCallModalOpen] = useState(false)

  // Business settings state
  const [businessName, setBusinessName] = useState('My Business')
  const [businessHours, setBusinessHours] = useState('9:00 AM - 5:00 PM')
  const [greetingText, setGreetingText] = useState(
    'Thank you for calling. How may I assist you today?'
  )

  useEffect(() => {
    if (sampleDataEnabled) {
      setCallLogs(generateMockCalls())
    } else {
      setCallLogs([])
      setSelectedCall(null)
    }
  }, [sampleDataEnabled])

  const filteredCalls = callLogs.filter((call) => {
    const matchesSearch =
      call.callerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.callerPhone.includes(searchQuery) ||
      (call.message?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)

    const matchesOutcome = outcomeFilter === 'all' || call.outcome === outcomeFilter

    return matchesSearch && matchesOutcome
  })

  const stats = {
    totalCalls: callLogs.length,
    answeredRate: callLogs.length > 0 ? Math.round((callLogs.filter((c) => c.outcome === 'answered').length / callLogs.length) * 100) : 0,
    pendingMessages: callLogs.filter((c) => c.status === 'new' || c.status === 'in-progress').length,
    avgDuration: callLogs.length > 0 ? Math.round(callLogs.reduce((sum, c) => sum + c.duration, 0) / callLogs.length) : 0,
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground">
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <div
          className={`bg-[hsl(35,25%,90%)] border-r border-[hsl(35,20%,85%)] transition-all duration-300 ${
            sidebarOpen ? 'w-64' : 'w-0'
          } overflow-hidden`}
        >
          <div className="h-full flex flex-col">
            <div className="p-6 border-b border-[hsl(35,20%,85%)]">
              <h1 className="text-2xl font-bold font-serif text-[hsl(27,61%,26%)]">AI Receptionist</h1>
              <p className="text-sm text-muted-foreground mt-1">24/7 Voice Assistant</p>
            </div>

            <nav className="flex-1 p-4">
              <Button
                variant={activeTab === 'dashboard' ? 'default' : 'ghost'}
                className={`w-full justify-start mb-2 ${
                  activeTab === 'dashboard' ? 'bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]' : ''
                }`}
                onClick={() => setActiveTab('dashboard')}
              >
                <Phone className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              <Button
                variant={activeTab === 'settings' ? 'default' : 'ghost'}
                className={`w-full justify-start ${
                  activeTab === 'settings' ? 'bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]' : ''
                }`}
                onClick={() => setActiveTab('settings')}
              >
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </nav>

            <div className="p-4 border-t border-[hsl(35,20%,85%)]">
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="sample-data" className="text-sm font-medium">
                  Sample Data
                </Label>
                <Switch id="sample-data" checked={sampleDataEnabled} onCheckedChange={setSampleDataEnabled} />
              </div>
              <p className="text-xs text-muted-foreground">Show example call history</p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-card border-b border-border/30 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(!sidebarOpen)}>
                  <Menu className="h-5 w-5" />
                </Button>
                <h2 className="text-xl font-semibold font-serif">
                  {activeTab === 'dashboard' ? 'Call Dashboard' : 'Business Settings'}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                {activeTab === 'dashboard' && (
                  <Button
                    onClick={() => setCallModalOpen(true)}
                    className="bg-accent text-accent-foreground hover:bg-accent/90"
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Make Test Call
                  </Button>
                )}
                <div className="flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg border border-emerald-200">
                  <div className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-sm font-medium">Active</span>
                </div>
              </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'dashboard' ? (
              <div className="h-full flex">
                {/* Left: Call List */}
                <div className="flex-1 flex flex-col overflow-hidden border-r border-border/30">
                  {/* Stats */}
                  <div className="p-6 border-b border-border/30 bg-background">
                    <div className="grid grid-cols-4 gap-4">
                      <StatCard
                        title="Total Calls"
                        value={stats.totalCalls.toString()}
                        subtitle="Today"
                        icon={Phone}
                      />
                      <StatCard
                        title="Answer Rate"
                        value={`${stats.answeredRate}%`}
                        subtitle="Successful connections"
                        icon={Phone}
                      />
                      <StatCard
                        title="Pending"
                        value={stats.pendingMessages.toString()}
                        subtitle="Messages to review"
                        icon={AlertCircle}
                      />
                      <StatCard
                        title="Avg Duration"
                        value={`${Math.floor(stats.avgDuration / 60)}:${(stats.avgDuration % 60).toString().padStart(2, '0')}`}
                        subtitle="Call length"
                        icon={Phone}
                      />
                    </div>
                  </div>

                  {/* Filters */}
                  <div className="p-4 border-b border-border/30 bg-card space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by name, phone, or message..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Select value={outcomeFilter} onValueChange={setOutcomeFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filter by outcome" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Outcomes</SelectItem>
                        <SelectItem value="answered">Answered</SelectItem>
                        <SelectItem value="voicemail">Voicemail</SelectItem>
                        <SelectItem value="routed">Routed</SelectItem>
                        <SelectItem value="missed">Missed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Call List */}
                  <ScrollArea className="flex-1">
                    {!sampleDataEnabled ? (
                      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                        <Phone className="h-16 w-16 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">No Calls Yet</h3>
                        <p className="text-sm text-muted-foreground max-w-md">
                          Enable "Sample Data" in the sidebar to see example call history, or make a test call using the
                          Settings panel.
                        </p>
                      </div>
                    ) : filteredCalls.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                        <Search className="h-16 w-16 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">No Matching Calls</h3>
                        <p className="text-sm text-muted-foreground">Try adjusting your search or filters</p>
                      </div>
                    ) : (
                      <div>
                        {filteredCalls.map((call) => (
                          <CallLogRow
                            key={call.id}
                            call={call}
                            onClick={() => setSelectedCall(call)}
                            isSelected={selectedCall?.id === call.id}
                          />
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </div>

                {/* Right: Call Details */}
                <div className="w-96 bg-card">
                  {selectedCall ? (
                    <CallDetailPanel call={selectedCall} onClose={() => setSelectedCall(null)} />
                  ) : (
                    <div className="h-full flex items-center justify-center p-8 text-center">
                      <div>
                        <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">No Call Selected</h3>
                        <p className="text-sm text-muted-foreground">
                          Select a call from the list to view details, transcript, and recording
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <ScrollArea className="h-full">
                <div className="p-6 max-w-4xl mx-auto space-y-6">
                  <Tabs defaultValue="business" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="business">Business Info</TabsTrigger>
                      <TabsTrigger value="voice">Voice Settings</TabsTrigger>
                      <TabsTrigger value="knowledge">Knowledge Base</TabsTrigger>
                    </TabsList>

                    <TabsContent value="business" className="space-y-6 mt-6">
                      <Card className="border-border/50">
                        <CardHeader>
                          <CardTitle className="font-serif">Business Information</CardTitle>
                          <CardDescription>Configure your business details for the receptionist</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <Label htmlFor="business-name">Business Name</Label>
                            <Input
                              id="business-name"
                              value={businessName}
                              onChange={(e) => setBusinessName(e.target.value)}
                              placeholder="Enter your business name"
                              className="mt-2"
                            />
                          </div>

                          <div>
                            <Label htmlFor="business-hours">Business Hours</Label>
                            <Input
                              id="business-hours"
                              value={businessHours}
                              onChange={(e) => setBusinessHours(e.target.value)}
                              placeholder="e.g., 9:00 AM - 5:00 PM"
                              className="mt-2"
                            />
                          </div>

                          <div>
                            <Label htmlFor="address">Address</Label>
                            <Textarea
                              id="address"
                              placeholder="Enter your business address"
                              className="mt-2"
                              rows={3}
                            />
                          </div>

                          <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                            Save Business Info
                          </Button>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="voice" className="space-y-6 mt-6">
                      <Card className="border-border/50">
                        <CardHeader>
                          <CardTitle className="font-serif">Greeting & Voice</CardTitle>
                          <CardDescription>Customize how your receptionist greets callers</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <Label htmlFor="greeting">Greeting Message</Label>
                            <Textarea
                              id="greeting"
                              value={greetingText}
                              onChange={(e) => setGreetingText(e.target.value)}
                              placeholder="Enter custom greeting"
                              className="mt-2"
                              rows={4}
                            />
                            <p className="text-xs text-muted-foreground mt-2">
                              This message will be spoken when callers connect
                            </p>
                          </div>

                          <div>
                            <Label htmlFor="voice-select">Voice Selection</Label>
                            <Select defaultValue="professional">
                              <SelectTrigger id="voice-select" className="mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="professional">Professional (Default)</SelectItem>
                                <SelectItem value="friendly">Friendly</SelectItem>
                                <SelectItem value="formal">Formal</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                            Save Voice Settings
                          </Button>
                        </CardContent>
                      </Card>

                      <VoiceCallInterface />
                    </TabsContent>

                    <TabsContent value="knowledge" className="space-y-6 mt-6">
                      <KnowledgeBaseManager />

                      <Card className="border-border/50">
                        <CardHeader>
                          <CardTitle className="font-serif">Routing Rules</CardTitle>
                          <CardDescription>Configure call routing and department transfers</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <Label>Sales Department</Label>
                            <Input placeholder="Extension or phone number" className="mt-2" />
                          </div>

                          <div>
                            <Label>Support Department</Label>
                            <Input placeholder="Extension or phone number" className="mt-2" />
                          </div>

                          <div>
                            <Label>General Inquiries</Label>
                            <Input placeholder="Extension or phone number" className="mt-2" />
                          </div>

                          <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                            Save Routing Rules
                          </Button>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>

                  {/* Agent Status */}
                  <Card className="border-border/50 bg-muted/30">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground tracking-wide mb-1">POWERED BY</p>
                          <p className="text-sm font-semibold text-foreground">Voice Receptionist Agent</p>
                          <p className="text-xs text-muted-foreground mt-0.5">ID: {VOICE_AGENT_ID.slice(0, 12)}...</p>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg border border-emerald-200">
                          <div className="h-2 w-2 bg-emerald-500 rounded-full" />
                          <span className="text-xs font-medium">Active</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            )}
          </div>
        </div>
      </div>

      {/* Test Call Modal */}
      {callModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-border/30">
              <h3 className="text-xl font-semibold font-serif text-foreground">Test Voice Call</h3>
              <Button variant="ghost" size="sm" onClick={() => setCallModalOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              <VoiceCallInterface />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
