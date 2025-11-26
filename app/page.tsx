"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { WebGLShader } from "@/components/webgl-shader"
import { SplitForm } from "@/components/split-form"
import { SplitList } from "@/components/split-list"
import Image from "next/image"

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0)

  const handleSplitCreated = () => {
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <main className="min-h-screen relative">
      <WebGLShader />

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-start p-4 pt-8">
        <motion.div
          className="absolute top-20 left-1/2 transform -translate-x-1/2 w-96 h-64 bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-purple-500/20 rounded-full blur-3xl"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />

        <motion.div
          className="absolute top-20 left-1/2 transform -translate-x-1/2 w-96 h-64 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-purple-500/10 rounded-full blur-3xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 3, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
        />

        <div className="text-center mb-12 mt-4 relative z-20">
          <motion.div
            className="flex items-center justify-center mb-6"
            initial={{ opacity: 0, scale: 0.5, rotate: -180 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, type: "spring", stiffness: 100 }}
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 blur-lg"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: [0, 0.6, 0] }}
              transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY, delay: 0.3 }}
              style={{ width: 100, height: 100 }}
            />
            <Image
              src="/images/ss.png"
              alt="SplitSense Logo"
              width={64}
              height={64}
              className="w-16 h-16 relative z-10"
            />
          </motion.div>

          <motion.h1
            className="text-5xl font-bold text-white mb-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            SplitSense
          </motion.h1>

          <motion.p
            className="text-lg text-slate-300"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            Smart bill splitting with fair algorithms
          </motion.p>
        </div>

        <div className="w-full max-w-2xl space-y-8 relative z-20">
          <SplitForm onSplitCreated={handleSplitCreated} />
          <SplitList refreshTrigger={refreshKey} />
        </div>
      </div>
    </main>
  )
}
