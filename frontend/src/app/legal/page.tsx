"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Check } from "lucide-react";

const SECTIONS = [
  {
    title: "一、服务性质",
    body: "本工具是个人创作辅助工具，不是内容发布平台。所有 AI 输出仅在您的浏览器本地生成和存储，不会上传到任何服务器或对外展示。本项目为纯前端应用，无后端服务器运营。",
  },
  {
    title: "二、AI 输出免责",
    body: "AI 生成的内容不保证真实、准确、合法。您需自行核实所有 AI 输出的准确性与合规性。因 AI 输出造成的任何后果由用户自行承担。本项目不对 AI 输出的任何错误、遗漏、误导性信息承担责任。",
  },
  {
    title: "三、禁止用途",
    body: "用户不得将本工具用于以下用途：\n1. 生成违反中华人民共和国法律法规的内容\n2. 生成危害国家安全、社会稳定的内容\n3. 生成涉及未成年人的色情、暴力等不当内容\n4. 生成侵犯他人知识产权、肖像权、隐私权的内容\n5. 生成误导性信息、虚假信息\n6. 协助他人进行违法活动\n7. 任何违反当地法律法规的用途",
  },
  {
    title: "四、数据与隐私",
    body: "本项目为纯前端应用，无后端服务器。您的所有创作数据（世界观、人物、对话等）仅存储在您当前浏览器的本地存储中。本项目不收集、不存储、不传输任何用户个人信息。IP 地址、设备信息等仅由浏览器自身管理，本项目代码不读取、不记录。",
  },
  {
    title: "五、知识产权",
    body: "您通过本工具创作的内容归您本人所有。AI 生成的内容可能涉及训练数据中的版权元素，您需确保最终作品符合相关版权法规。本项目使用的图标、字体等资源均为免费授权。",
  },
  {
    title: "六、第三方服务",
    body: "本工具会直接请求您配置的第三方 LLM API。这些 API 的服务条款、隐私政策由相应服务商负责。本项目不对第三方服务的可用性、安全性、合规性承担责任。",
  },
  {
    title: "七、责任限制",
    body: "因使用本工具造成的任何直接或间接损失，包括但不限于：数据丢失、AI 输出误导、法律纠纷、利润损失等，本项目不承担任何责任。用户需自行评估使用本工具的风险。",
  },
  {
    title: "八、条款更新",
    body: "本使用条款可能不时更新。更新后的条款将在本页面公布，继续使用本工具即视为同意更新后的条款。",
  },
];

export default function LegalPage() {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);

  const handleAgree = () => {
    localStorage.setItem("wa-legal-agreed", "true");
    router.push("/login");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "var(--wa-background)",
      }}
    >
      <div
        className="wa-glass wa-anim-fade-up"
        style={{ maxWidth: 640, width: "100%", maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden" }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", padding: "32px 32px 16px" }}>
          <Shield size={40} style={{ color: "var(--wa-primary)", marginBottom: 12 }} />
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>使用条款与合规声明</h1>
          <p className="wa-text-sm wa-muted">请仔细阅读以下条款后继续 · WorldviewAssistance</p>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 32px 16px" }}>
          {SECTIONS.map((s, i) => (
            <div key={i} style={{ marginBottom: 20 }}>
              <h2
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  marginBottom: 6,
                  color: s.title.includes("禁止") ? "var(--state-error)" : "var(--wa-foreground)",
                }}
              >
                {s.title}
              </h2>
              <p className="wa-text-sm" style={{ lineHeight: 1.7, whiteSpace: "pre-line", color: "var(--wa-foreground)" }}>
                {s.body}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            borderTop: "1px solid var(--wa-border)",
            padding: "20px 32px",
            flexShrink: 0,
          }}
        >
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
              marginBottom: 16,
              fontSize: 14,
            }}
          >
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "var(--wa-primary)" }}
            />
            <span>我已阅读并同意以上条款，承诺合法使用本工具</span>
          </label>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button
              className="wa-btn wa-btn-secondary"
              onClick={() => setAgreed(false)}
            >
              不同意
            </button>
            <button
              className="wa-btn wa-btn-primary"
              disabled={!agreed}
              onClick={handleAgree}
            >
              {agreed && <Check size={16} />}
              同意并继续
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
