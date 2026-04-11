/**
 * Chat page — real-time WebSocket chat between ride owner and passengers.
 *
 * WebSocket connection:
 *   ws://<host>/ws/ride/<ride_id>/?token=<access_token>
 *
 * Events received:
 *   { type: 'history', messages: [...] }
 *   { type: 'chat_message', message, sender_id, sender_name, timestamp, message_id }
 *
 * Events sent:
 *   { type: 'chat_message', message: 'hello' }
 */
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import * as api from '../api/api'

export default function Chat() {
  const { rideId } = useParams()
  const { user } = useSelector((s) => s.auth)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState('')
  const wsRef = useRef(null)
  const bottomRef = useRef(null)

  // Normalize REST API message shape → consistent format
  const normalizeRestMsg = (msg) => ({
    id: msg.id,
    content: msg.content,
    sender_id: msg.sender_id,
    sender_name: msg.sender_name,
    timestamp: msg.timestamp,
  })

  // Normalize WebSocket message shape → consistent format
  const normalizeWsMsg = (data) => ({
    id: data.message_id,
    content: data.message,
    sender_id: data.sender_id,
    sender_name: data.sender_name,
    timestamp: data.timestamp,
  })

  useEffect(() => {
    // Load chat history via REST API
    api.getChatHistory(rideId)
      .then(({ data }) => {
        const results = Array.isArray(data) ? data : data.results || []
        setMessages(results.map(normalizeRestMsg))
      })
      .catch(() => setError('Could not load chat history'))

    // Open WebSocket with reconnection (INT-03)
    const token = localStorage.getItem('access_token')
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsHost = import.meta.env.VITE_WS_HOST || window.location.host
    let retryCount = 0
    let retryTimeout = null

    const connectWs = () => {
      try {
        const ws = new WebSocket(`${wsProtocol}//${wsHost}/ws/ride/${rideId}/?token=${token}`)
        wsRef.current = ws

        ws.onopen = () => { setConnected(true); setError(''); retryCount = 0 }
        ws.onclose = () => {
          setConnected(false)
          // Auto-reconnect with exponential backoff (max 30s)
          const delay = Math.min(1000 * 2 ** retryCount, 30000)
          retryCount++
          retryTimeout = setTimeout(connectWs, delay)
        }
        ws.onerror = () => { setConnected(false); setError('Chat server unavailable. Reconnecting...') }

        ws.onmessage = (e) => {
          const data = JSON.parse(e.data)
          if (data.type === 'history') {
            const history = (data.messages || []).map(normalizeWsMsg)
            setMessages(history)
          } else if (data.type === 'chat_message') {
            setMessages(prev => [...prev, normalizeWsMsg(data)])
          }
        }
      } catch {
        setError('Could not connect to chat server')
      }
    }

    connectWs()

    return () => {
      clearTimeout(retryTimeout)
      wsRef.current?.close()
    }
  }, [rideId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (e) => {
    e.preventDefault()
    if (!input.trim() || !connected) return
    // Backend consumer reads data.get('message'), NOT 'content'
    wsRef.current.send(JSON.stringify({ type: 'chat_message', message: input.trim() }))
    setInput('')
  }

  const formatTime = (ts) => ts ? new Date(ts).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <div className='max-w-2xl mx-auto px-4 py-4 h-[calc(100vh-80px)] flex flex-col'>
      {/* Header */}
      <div className='flex items-center justify-between mb-4'>
        <h1 className='text-xl font-bold'>💬 Ride Chat</h1>
        <span className={`badge text-xs ${connected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
          {connected ? '● Connected' : '○ Disconnected'}
        </span>
      </div>

      {/* Error banner */}
      {error && (
        <div className='bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200 rounded-xl p-3 mb-3 text-sm'>
          ⚠️ {error}
        </div>
      )}

      {/* Messages */}
      <div className='flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 space-y-3 mb-4 border border-gray-100 dark:border-gray-700'>
        {messages.length === 0 && (
          <div className='text-center text-gray-400 py-10'>
            <div className='text-4xl mb-2'>💬</div>
            <p>No messages yet. Say hello!</p>
          </div>
        )}
        {messages.map((msg, i) => {
          const isMe = msg.sender_id === user?.id
          return (
            <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[70%] ${isMe ? 'bg-primary text-white' : 'bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-100'} rounded-2xl px-4 py-2`}>
                {!isMe && (
                  <p className='text-xs font-semibold mb-1 opacity-70'>
                    {msg.sender_name || 'User'}
                  </p>
                )}
                <p className='text-sm'>{msg.content}</p>
                <p className={`text-xs mt-1 ${isMe ? 'text-white/70' : 'text-gray-400'} text-right`}>
                  {formatTime(msg.timestamp)}
                </p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className='flex gap-3'>
        <input
          className='input-field flex-1'
          placeholder={connected ? 'Type a message...' : 'Connecting...'}
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={!connected}
        />
        <button type='submit' disabled={!connected || !input.trim()} className='btn-primary px-6'>
          Send
        </button>
      </form>
    </div>
  )
}
