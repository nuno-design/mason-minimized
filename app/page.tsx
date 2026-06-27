"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { DotGridBg } from "@/components/dot-grid-bg"
import {
  RiGoogleLine,
  RiMicrosoftLine,
  RiGithubLine,
  RiBuildingLine,
  RiMailLine,
} from "@remixicon/react"
import { MasonIcon } from "@/components/mason-logo"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import styles from "./page.module.css"

const ease = [0.16, 1, 0.3, 1] as const
const enter = (delay: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease, delay },
})

export default function Page() {
  const router = useRouter()

  useEffect(() => {
    try {
      sessionStorage.removeItem("mason_aws_account")
    } catch {}
  }, [])

  function handleAuth() {
    router.push("/connect")
  }

  return (
    <main className={styles.root}>
      <DotGridBg deadZone={{ width: 440, height: 600 }} />

      <div className={styles.container}>
        <motion.div className={styles.cardHeader} {...enter(0)}>
          <MasonIcon className={`${styles.logo} text-primary`} />
          <h1 className={styles.heading}>Welcome to Mason</h1>
          <p className={styles.subheading}>Plan, provision, track</p>
        </motion.div>

        <motion.div className={styles.providerList} {...enter(0.1)}>
          {([
            { icon: RiGoogleLine, label: "Google" },
            { icon: RiMicrosoftLine, label: "Microsoft" },
            { icon: RiGithubLine, label: "GitHub" },
            { icon: RiBuildingLine, label: "Company SSO" },
          ] as const).map((provider) => (
            <div key={provider.label}>
              <Button
                variant="secondary"
                className="w-full"
                onClick={handleAuth}
              >
                <provider.icon className={styles.providerIcon} />
                {provider.label}
              </Button>
            </div>
          ))}
        </motion.div>

        <motion.div className={styles.divider} {...enter(0.2)}>
          <Separator className={styles.dividerLine} />
          <span className={styles.dividerLabel}>or</span>
          <Separator className={styles.dividerLine} />
        </motion.div>

        <motion.form
          className={styles.emailSection}
          onSubmit={(e) => {
            e.preventDefault()
            handleAuth()
          }}
          {...enter(0.3)}
        >
          <label htmlFor="email" className={styles.emailLabel}>
            Email
          </label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
          />
          <Button type="submit" className="mt-1.5">
            <RiMailLine />
            Get magic link
          </Button>
        </motion.form>
      </div>
    </main>
  )
}
