"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

type MotionWrapperProps = HTMLMotionProps<"div"> & {
    children: ReactNode;
    delay?: number;
};

export function MotionPage({
    children,
    delay = 0,
    className,
    ...props
}: MotionWrapperProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay, ease: EASE_OUT_EXPO }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}

export function MotionReveal({
    children,
    delay = 0,
    className,
    ...props
}: MotionWrapperProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.52, delay, ease: EASE_OUT_EXPO }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}

export function MotionStagger({
    children,
    delay = 0,
    className,
    ...props
}: MotionWrapperProps) {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        delayChildren: delay,
                        staggerChildren: 0.06,
                    },
                },
            }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}

export function MotionStaggerItem({
    children,
    className,
    ...props
}: Omit<MotionWrapperProps, "delay">) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 14, scale: 0.985 },
                visible: {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: {
                        duration: 0.44,
                        ease: EASE_OUT_EXPO,
                    },
                },
            }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}

export function MotionFloat({
    children,
    className,
    ...props
}: Omit<MotionWrapperProps, "delay">) {
    return (
        <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{
                duration: 4.5,
                repeat: Infinity,
                ease: "easeInOut",
            }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}
