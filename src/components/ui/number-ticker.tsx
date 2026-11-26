"use client"

import { useCallback, useEffect, useRef, type ComponentPropsWithoutRef } from "react"
import { useInView, useMotionValue, useSpring, useReducedMotion } from "motion/react"

import { cn } from "@/lib/cn"
import { toPersianDigits } from "@/lib/utils"

interface NumberTickerProps extends ComponentPropsWithoutRef<"span"> {
  value: number
  startValue?: number
  direction?: "up" | "down"
  delay?: number
  decimalPlaces?: number
}

export function NumberTicker({
  value,
  startValue = 0,
  direction = "up",
  delay = 0,
  className,
  decimalPlaces = 0,
  ...props
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const motionValue = useMotionValue(direction === "down" ? value : startValue)
  const springValue = useSpring(motionValue, {
    damping: 60,
    stiffness: 100,
  })
  // Animate only when at least 40% of the ticker is visible, so rows of
  // tickers do not all start at once while scrolling.
  const isInView = useInView(ref, { once: true, amount: 0.4 })

  // Persian digits are applied inside the component (pure utility, safe on
  // the client) so server components never pass a function as a prop.
  const format = useCallback(
    (v: number) => {
      const formatted = Intl.NumberFormat("en-US", {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      }).format(Number(v.toFixed(decimalPlaces)))
      return toPersianDigits(formatted)
    },
    [decimalPlaces],
  )

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null

    if (isInView && !reduced) {
      timer = setTimeout(() => {
        motionValue.set(direction === "down" ? startValue : value)
      }, delay * 1000)
    }

    return () => {
      if (timer !== null) {
        clearTimeout(timer)
      }
    }
  }, [motionValue, isInView, delay, value, direction, startValue, reduced])

  useEffect(() => {
    if (reduced) {
      // Reduced motion: show the final value without any animation.
      if (ref.current) {
        ref.current.textContent = format(value)
      }
      return
    }
    return springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = format(latest)
      }
    })
  }, [springValue, reduced, format, value])

  return (
    <span
      ref={ref}
      className={cn(
        "inline-block tracking-wider tabular-nums",
        className,
      )}
      {...props}
    >
      {reduced ? format(value) : toPersianDigits(startValue)}
    </span>
  )
}
