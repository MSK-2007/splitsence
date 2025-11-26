"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"

interface Participant {
  name: string
  amount_owed: number
}

interface Split {
  id: string
  name: string
  total_amount: number
  created_at: string
  participants?: Participant[]
  line_items?: LineItem[]
}

interface LineItem {
  name: string
  price: number
  quantity: number
  participants: string[]
}

export function SplitList({ refreshTrigger }: { refreshTrigger?: number }) {
  const [splits, setSplits] = useState<Split[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  const formatINR = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const calculateBreakdown = (participants: Participant[], lineItems: LineItem[] = []) => {
    const breakdown: Record<string, number> = {}

    // Initialize all participants with 0
    participants.forEach((p) => {
      breakdown[p.name] = 0
    })

    // Calculate amounts from line items
    if (lineItems && lineItems.length > 0) {
      lineItems.forEach((item: LineItem) => {
        const totalItemCost = item.price * item.quantity
        const perPersonCost = totalItemCost / item.participants.length
        item.participants.forEach((participantName: string) => {
          breakdown[participantName] = (breakdown[participantName] || 0) + perPersonCost
        })
      })
    }

    return breakdown
  }

  useEffect(() => {
    fetchSplits()
  }, [refreshTrigger])

  const fetchSplits = async () => {
    setIsLoading(true)
    try {
      const { data: splitsData, error: splitsError } = await supabase
        .from("splits")
        .select("*")
        .order("created_at", { ascending: false })

      if (splitsError) throw splitsError

      // Fetch participants and line items for each split
      const splitsWithDetails = await Promise.all(
        (splitsData || []).map(async (split) => {
          const { data: participants, error: participantsError } = await supabase
            .from("participants")
            .select("name, amount_owed")
            .eq("split_id", split.id)

          const { data: lineItems, error: lineItemsError } = await supabase
            .from("line_items")
            .select("*")
            .eq("split_id", split.id)

          if (participantsError) throw participantsError
          if (lineItemsError) throw lineItemsError

          return {
            ...split,
            participants: participants || [],
            line_items: lineItems || [],
          }
        }),
      )

      setSplits(splitsWithDetails)
    } catch (err) {
      console.error("Failed to fetch splits:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const deleteSplit = async (id: string) => {
    try {
      await supabase.from("participants").delete().eq("split_id", id)
      await supabase.from("line_items").delete().eq("split_id", id)
      const { error } = await supabase.from("splits").delete().eq("id", id)
      if (error) throw error
      setSplits(splits.filter((s) => s.id !== id))
    } catch (err) {
      console.error("Failed to delete split:", err)
    }
  }

  if (isLoading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10 max-w-3xl mx-auto">
        <div className="backdrop-blur-md bg-white/10 border border-white/20 rounded-lg p-6">
          <p className="text-center text-white/70">Loading splits...</p>
        </div>
      </motion.div>
    )
  }

  if (splits.length === 0) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10 max-w-3xl mx-auto">
        <div className="backdrop-blur-md bg-white/10 border border-white/20 rounded-lg p-6">
          <p className="text-center text-white/70">No splits yet. Create one to get started!</p>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10 max-w-3xl mx-auto space-y-4">
      <h2 className="text-2xl font-bold text-white px-4">Your Splits</h2>
      {splits.map((split, index) => {
        const breakdown = calculateBreakdown(split.participants || [], split.line_items)

        return (
          <motion.div
            key={split.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <div className="backdrop-blur-md bg-white/10 border border-white/20 rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">{split.name}</h3>
                    <p className="text-sm text-white/60">{new Date(split.created_at).toLocaleDateString()}</p>
                  </div>
                  <Button variant="destructive" size="sm" onClick={() => deleteSplit(split.id)}>
                    Delete
                  </Button>
                </div>

                <div className="mb-4 p-3 bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded border border-white/20">
                  <p className="text-white/70 text-sm mb-1">Total Amount</p>
                  <p className="text-2xl font-bold text-blue-400">{formatINR(split.total_amount)}</p>
                </div>

                {split.participants && split.participants.length > 0 && (
                  <div>
                    <p className="text-white/70 text-sm font-semibold mb-3">Breakdown</p>
                    <ScrollArea className="h-auto max-h-40">
                      <div className="space-y-2 pr-4">
                        {split.participants.map((participant) => (
                          <motion.div
                            key={participant.name}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex justify-between items-center bg-white/5 p-2 rounded"
                          >
                            <span className="text-white font-medium">{participant.name}</span>
                            <Badge className="bg-green-600 text-white">
                              {formatINR(breakdown[participant.name] || 0)}
                            </Badge>
                          </motion.div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
