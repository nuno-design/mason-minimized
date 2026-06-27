"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { createPortal } from "react-dom"
import { motion } from "framer-motion"
import { Check, Circle, Globe, Minus, Plus, Square, X } from "lucide-react"

type Todo = { id: number; text: string; done: boolean }

function TodoApp() {
 const [todos, setTodos] = useState<Todo[]>([
 { id: 1, text: "Configure load balancer", done: true },
 { id: 2, text: "Set up database backups", done: true },
 { id: 3, text: "Review security groups", done: false },
 { id: 4, text: "Enable monitoring alerts", done: false },
 ])
 const [input, setInput] = useState("")

 function addTodo() {
 if (!input.trim()) return
 setTodos((prev) => [...prev, { id: Date.now(), text: input.trim(), done: false }])
 setInput("")
 }

 function toggle(id: number) {
 setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
 }

 function remove(id: number) {
 setTodos((prev) => prev.filter((t) => t.id !== id))
 }

 const doneCount = todos.filter((t) => t.done).length

 return (
 <div className="flex h-full flex-col p-4">
 <div className="mb-4">
 <h2 className="text-sm text-neutral-900">Tasks</h2>
 <p className="text-xs text-neutral-500">{doneCount} of {todos.length} completed</p>
 </div>

 <div className="mb-3 flex gap-2">
 <input
 className="flex-1 rounded-2xl border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"
 placeholder="Add a task..."
 value={input}
 onChange={(e) => setInput(e.target.value)}
 onKeyDown={(e) => e.key === "Enter" && addTodo()}
 />
 <button
 onClick={addTodo}
 className="rounded-2xl bg-neutral-900 px-3 py-2 text-xs text-white transition-colors hover:bg-neutral-800"
 >
 <Plus className="size-3.5" />
 </button>
 </div>

 <div className="flex-1 space-y-0.5 overflow-y-auto">
 {todos.map((todo) => (
 <div
 key={todo.id}
 className="group flex items-center gap-2.5 rounded-2xl px-2.5 py-2 transition-colors hover:bg-neutral-100"
 >
 <button onClick={() => toggle(todo.id)} className="shrink-0">
 {todo.done ? (
 <Check className="size-3.5 text-foreground" />
 ) : (
 <Circle className="size-3.5 text-neutral-300" />
 )}
 </button>
 <span className={`flex-1 text-xs ${todo.done ? "text-neutral-400 line-through" : "text-neutral-700"}`}>
 {todo.text}
 </span>
 <button
 onClick={() => remove(todo.id)}
 className="shrink-0 text-neutral-300 opacity-0 transition-opacity hover:text-neutral-600 group-hover:opacity-100"
 >
 <X className="size-3" />
 </button>
 </div>
 ))}
 </div>
 </div>
 )
}

export function MiniBrowser({ url = "todo.sandbox.mason.dev", onClose }: { url?: string; onClose?: () => void }) {
 const [mounted, setMounted] = useState(false)
 const [isMinimized, setIsMinimized] = useState(false)
 const [pos, setPos] = useState({ x: 0, y: 0 })
 const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null)

 useEffect(() => {
 setMounted(true)
 // Center horizontally, offset from top
 setPos({ x: Math.round(window.innerWidth / 2 - 180), y: 100 })
 }, [])

 const handleMouseDown = useCallback((e: React.MouseEvent) => {
 dragRef.current = { startX: e.clientX, startY: e.clientY, originX: pos.x, originY: pos.y }

 function handleMouseMove(ev: MouseEvent) {
 if (!dragRef.current) return
 const w = 360
 const h = 400
 const newX = dragRef.current.originX + (ev.clientX - dragRef.current.startX)
 const newY = dragRef.current.originY + (ev.clientY - dragRef.current.startY)
 setPos({
 x: Math.max(0, Math.min(newX, window.innerWidth - w)),
 y: Math.max(0, Math.min(newY, window.innerHeight - h)),
 })
 }

 function handleMouseUp() {
 dragRef.current = null
 window.removeEventListener("mousemove", handleMouseMove)
 window.removeEventListener("mouseup", handleMouseUp)
 }

 window.addEventListener("mousemove", handleMouseMove)
 window.addEventListener("mouseup", handleMouseUp)
 }, [pos])

 if (!mounted) return null

 return createPortal(
 <motion.div
 className="fixed flex flex-col overflow-hidden rounded-4xl bg-white ring-1 ring-black/20 shadow-2xl"
 style={{ left: pos.x, top: pos.y, width: 360, height: isMinimized ? "auto" : 400, zIndex: 9999 }}
 initial={{ opacity: 0, scale: 0.95, y: 10 }}
 animate={{ opacity: 1, scale: 1, y: 0 }}
 transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
 >
 {/* Title bar */}
 <div
 className="flex shrink-0 cursor-grab items-center justify-between border-b border-neutral-100 bg-neutral-50 px-3 py-2 active:cursor-grabbing"
 onMouseDown={handleMouseDown}
 >
 <div className="flex items-center gap-1.5">
 <button
 onClick={(e) => { e.stopPropagation(); onClose?.() }}
 aria-label="Close"
 className="size-2.5 rounded-full bg-[#ff5f57] transition-opacity hover:opacity-80"
 />
 <button
 onClick={(e) => { e.stopPropagation(); setIsMinimized((v) => !v) }}
 aria-label="Minimize"
 className="size-2.5 rounded-full bg-[#febc2e] transition-opacity hover:opacity-80"
 />
 <span aria-hidden className="size-2.5 rounded-full bg-[#28c840]" />
 </div>
 <div className="flex items-center gap-1.5 rounded-full bg-neutral-200/60 px-3 py-1">
 <Globe className="size-3 text-neutral-400" />
 <span className="text-xs text-neutral-500">{url}</span>
 </div>
 <div className="w-[52px]" />
 </div>

 {/* Content */}
 {!isMinimized && (
 <div className="flex-1 overflow-hidden bg-white">
 <TodoApp />
 </div>
 )}
 </motion.div>,
 document.body,
 )
}
