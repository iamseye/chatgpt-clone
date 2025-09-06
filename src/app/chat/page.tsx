"use client"

import { useChat } from "@ai-sdk/react"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useState, FormEvent } from "react"

export default function ChatPage() {
  const { messages, status, sendMessage, stop, error, regenerate } = useChat()
  const [text, setText] = useState("")

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    sendMessage({ text: value })
    setText("")
  }

  return (
    <div className="container mx-auto p-4 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>AI Chat</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="p-0">
          <ScrollArea className="h-[60vh] p-4">
            <div className="space-y-4">
              {messages.map((m) => (
                <div key={m.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={m.role === "user" ? "default" : "secondary"}>
                      {m.role}
                    </Badge>
                  </div>
                  <div className="whitespace-pre-wrap leading-relaxed">
                    {m.parts?.map((part, i: number) => {
                      type TextPart = { type: 'text'; text: string }
                      const p = part as Partial<TextPart>
                      return p?.type === 'text' ? <span key={i}>{p.text}</span> : null
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
        <Separator />
        <CardFooter className="flex-col gap-3 items-stretch">
          {error && (
            <div className="text-sm text-red-600">An error occurred. <Button variant="link" className="px-2" onClick={() => regenerate()}>Retry</Button></div>
          )}
          <form onSubmit={onSubmit} className="flex w-full gap-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message..."
              autoFocus
            />
            <Button type="submit" disabled={status === 'submitted' || status === 'streaming'}>Send</Button>
            {(status === 'submitted' || status === 'streaming') && (
              <Button type="button" variant="secondary" onClick={() => stop()}>Stop</Button>
            )}
          </form>
        </CardFooter>
      </Card>
    </div>
  )
}
