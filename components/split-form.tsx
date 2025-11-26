"use client"

import type React from "react"
import { useState } from "react"
import { motion } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"

interface Participant {
  name: string
  email: string
}

interface LineItem {
  id: string
  name: string
  price: number
  quantity: number
  participants: string[]
}

export function SplitForm({ onSplitCreated }: { onSplitCreated: () => void }) {
  const [splitName, setSplitName] = useState("")
  const [totalAmount, setTotalAmount] = useState("")
  const [participants, setParticipants] = useState<Participant[]>([{ name: "", email: "" }])
  const [lineItems, setLineItems] = useState<LineItem[]>([])
  const [itemName, setItemName] = useState("")
  const [itemPrice, setItemPrice] = useState("")
  const [itemQuantity, setItemQuantity] = useState("1")
  const [selectedParticipantsForItem, setSelectedParticipantsForItem] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const supabase = createClient()

  const addParticipant = () => {
    setParticipants([...participants, { name: "", email: "" }])
  }

  const updateParticipant = (index: number, field: keyof Participant, value: string) => {
    const updated = [...participants]
    updated[index][field] = value
    setParticipants(updated)
  }

  const addLineItem = () => {
    if (!itemName || !itemPrice || selectedParticipantsForItem.length === 0) {
      setError("Please fill in item details and select participants")
      return
    }

    const newItem: LineItem = {
      id: Date.now().toString(),
      name: itemName,
      price: Number.parseFloat(itemPrice),
      quantity: Number.parseInt(itemQuantity) || 1,
      participants: selectedParticipantsForItem,
    }

    setLineItems([...lineItems, newItem])
    setItemName("")
    setItemPrice("")
    setItemQuantity("1")
    setSelectedParticipantsForItem([])
    setError("")
  }

  const removeLineItem = (id: string) => {
    setLineItems(lineItems.filter((item) => item.id !== id))
  }

  const toggleParticipantForItem = (participantName: string) => {
    setSelectedParticipantsForItem((prev) =>
      prev.includes(participantName) ? prev.filter((p) => p !== participantName) : [...prev, participantName],
    )
  }

  // Calculate amounts owed per person
  const calculateAmountsOwed = () => {
    const amounts: Record<string, number> = {}
    participants.forEach((p) => {
      if (p.name.trim()) amounts[p.name] = 0
    })

    lineItems.forEach((item) => {
      const totalItemCost = item.price * item.quantity
      const perPersonCost = totalItemCost / item.participants.length
      item.participants.forEach((participantName) => {
        amounts[participantName] = (amounts[participantName] || 0) + perPersonCost
      })
    })

    return amounts
  }

  const amountsOwed = calculateAmountsOwed()
  const calculatedTotal = Object.values(amountsOwed).reduce((a, b) => a + b, 0)

  const formatINR = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const total = calculatedTotal || Number.parseFloat(totalAmount)

      const { data: split, error: splitError } = await supabase
        .from("splits")
        .insert({
          name: splitName,
          total_amount: total,
        })
        .select()
        .single()

      if (splitError) throw splitError

      const participantData = participants
        .filter((p) => p.name.trim())
        .map((p) => ({
          split_id: split.id,
          name: p.name,
          email: p.email,
          amount_owed: amountsOwed[p.name] || 0,
        }))

      if (participantData.length > 0) {
        const { error: participantsError } = await supabase.from("participants").insert(participantData)
        if (participantsError) throw participantsError
      }

      // Insert line items
      if (lineItems.length > 0) {
        const itemsData = lineItems.map((item) => ({
          split_id: split.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          total_price: item.price * item.quantity,
          participants: item.participants,
        }))

        const { error: itemsError } = await supabase.from("line_items").insert(itemsData)
        if (itemsError) throw itemsError
      }

      // Reset form
      setSplitName("")
      setTotalAmount("")
      setParticipants([{ name: "", email: "" }])
      setLineItems([])
      onSplitCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create split")
    } finally {
      setIsLoading(false)
    }
  }

  const activeParticipants = participants.filter((p) => p.name.trim())

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative z-10 max-w-3xl mx-auto"
    >
      <div className="backdrop-blur-md bg-white/10 border border-white/20 rounded-lg p-6 shadow-2xl">
        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-white/10">
            <TabsTrigger value="basic">Create Split</TabsTrigger>
            <TabsTrigger value="details">Bill Details</TabsTrigger>
          </TabsList>

          {/* Basic Split Tab */}
          <TabsContent value="basic" className="mt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-1">Bill Name</label>
                <Input
                  placeholder="e.g., Dinner at Restaurant X"
                  value={splitName}
                  onChange={(e) => setSplitName(e.target.value)}
                  required
                  className="bg-white/5 border-white/20 text-white placeholder:text-white/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-1">Total Amount</label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="bg-white/5 border-white/20 text-white placeholder:text-white/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">Participants</label>
                <ScrollArea className="h-48 pr-4 mb-2">
                  <div className="space-y-2">
                    {participants.map((p, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex gap-2"
                      >
                        <Input
                          placeholder="Name"
                          value={p.name}
                          onChange={(e) => updateParticipant(idx, "name", e.target.value)}
                          className="bg-white/5 border-white/20 text-white placeholder:text-white/50"
                        />
                        <Input
                          placeholder="Email (optional)"
                          type="email"
                          value={p.email}
                          onChange={(e) => updateParticipant(idx, "email", e.target.value)}
                          className="bg-white/5 border-white/20 text-white placeholder:text-white/50"
                        />
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
                <Button
                  type="button"
                  variant="outline"
                  onClick={addParticipant}
                  className="w-full bg-white/5 border-white/20 text-white hover:bg-white/10"
                >
                  + Add Participant
                </Button>
              </div>

              {error && <p className="text-red-400 text-sm">{error}</p>}

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isLoading}>
                {isLoading ? "Creating..." : "Create Split"}
              </Button>
            </form>
          </TabsContent>

          {/* Bill Details Tab */}
          <TabsContent value="details" className="mt-6">
            <div className="space-y-6">
              {/* Add Item Section */}
              <div className="space-y-4 pb-4 border-b border-white/20">
                <h3 className="text-lg font-semibold text-white">Add Items</h3>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1">Item Name</label>
                    <Input
                      placeholder="e.g., Pizza"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-white/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1">Price</label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-white/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1">Qty</label>
                    <Input
                      type="number"
                      min="1"
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-white/50"
                    />
                  </div>
                </div>

                {/* Participant Selection */}
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-2">Assign to Participants</label>
                  <div className="flex flex-wrap gap-2">
                    {activeParticipants.map((participant) => (
                      <motion.div key={participant.name} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Badge
                          onClick={() => toggleParticipantForItem(participant.name)}
                          className={`cursor-pointer transition-all ${
                            selectedParticipantsForItem.includes(participant.name)
                              ? "bg-blue-600 hover:bg-blue-700"
                              : "bg-white/10 hover:bg-white/20"
                          }`}
                        >
                          {participant.name}
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={addLineItem}
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={!itemName || !itemPrice || selectedParticipantsForItem.length === 0}
                >
                  Add Item
                </Button>
              </div>

              {/* Items List */}
              {lineItems.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-white">Items Added</h3>
                  <ScrollArea className="h-64 pr-4">
                    <div className="space-y-2">
                      {lineItems.map((item) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="bg-white/5 border border-white/20 rounded p-3"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-semibold text-white">
                                {item.name} x{item.quantity}
                              </p>
                              <p className="text-sm text-white/70">
                                {formatINR(item.price * item.quantity)} ÷ {item.participants.length} people ={" "}
                                {formatINR((item.price * item.quantity) / item.participants.length)} each
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeLineItem(item.id)}
                              className="text-red-400 hover:text-red-300"
                            >
                              ✕
                            </Button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {item.participants.map((p) => (
                              <Badge key={p} className="bg-blue-600 text-xs">
                                {p}
                              </Badge>
                            ))}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              {/* Amount Summary */}
              {lineItems.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-white/20 rounded p-4"
                >
                  <h3 className="text-lg font-semibold text-white mb-3">How Much Each Person Owes</h3>
                  <div className="space-y-2">
                    {Object.entries(amountsOwed).map(([name, amount]) => (
                      <motion.div
                        key={name}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex justify-between items-center text-white"
                      >
                        <span className="font-medium">{name}</span>
                        <span className="text-lg font-bold text-green-400">{formatINR(amount)}</span>
                      </motion.div>
                    ))}
                    <div className="border-t border-white/20 pt-2 mt-2 flex justify-between items-center">
                      <span className="font-semibold text-white">Total</span>
                      <span className="text-lg font-bold text-blue-400">{formatINR(calculatedTotal)}</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {error && <p className="text-red-400 text-sm">{error}</p>}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </motion.div>
  )
}
