/**
 * Chat page — real-time WebSocket chat between ride driver and passengers.
 *
 * WebSocket connection:
 *   ws://localhost:8000/ws/chat/<ride_id>/?token=<access_token>
 *
 * Message types received:
 *   { type: 'chat_message', message: { id, sender, content, timestamp } }
 *   { type: 'user_joined', user: { id, name } }
 *
 * Sent:
 *   { type: 'chat_message', content: 'hello' }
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
  const wsRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    // Load chat history
    api.getChatHistory(rideId).then(({ data }) => setMessages(data)).catch(() => {})

    // Open WebSocket
    const token = localStorage.getItem('access_token')
    const ws = new WebSocket(`ws://localhost:8000/ws/chat/${rideId}/?token=${token}`)
    wsRef.current = ws

    ws.onopen = () => setConnected(true)
    ws.onclose = () => setConnected(false)
    ws.onerror = () => setConnected(false)

    ws.onmessage = (e) => {
      const data = JSON.parse(e.data)
      if (data.type === 'chat_message') {
        setMessages(prev => [...prev, data.message])
      }
    }

    return () => ws.close()
  }, [rideId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (e) => {
    e.preventDefault()
    if (!input.trim() || !connected) return
    wsRef.current.send(JSON.stringify({ type: 'chat_message', content: input.trim() }))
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

      {/* Messages */}
      <div className='flex-1 overflow-y-auto bg-gray-50 rounded-2xl p-4 space-y-3 mb-4'>
        {messages.length === 0 && (
          <div className='text-center text-gray-400 py-10'>
            <div className='text-4xl mb-2'>💬</div>
            <p>No messages yet. Say hello!</p>
          </div>
        )}
        {messages.map((msg, i) => {
          const isMe = msg.sender?.id === user?.id || msg.sender === user?.id
          return (
            <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[70%] ${isMe ? 'bg-primary text-white' : 'bg-white border border-gray-200 text-gray-800'} rounded-2xl px-4 py-2`}>
                {!isMe && (
                  <p className='text-xs font-semibold mb-1 opacity-70'>
                    {msg.sender?.full_name || 'User'}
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
