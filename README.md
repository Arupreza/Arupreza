<h1 align="center">Hi 👋, I'm Md Rezanur Islam</h1>
<h3 align="center">LLM Engineer · Agentic AI Developer · Edge AI & Automotive Security Researcher</h3>

<p align="center">
  <a href="https://github.com/Arupreza">
    <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&duration=4000&pause=1000&color=1A73E8&center=true&vCenter=true&width=820&lines=Building+production+LLM+and+agentic+AI+systems;Multi-agent+orchestration+with+LangGraph+and+MoE+routing;Fine-tuning+LLaMA+and+Qwen+via+LoRA,+QLoRA,+DPO,+PPO,+GRPO;Agentic+RAG+pipelines+with+pgvector+and+semantic+caching;Zero-shot+anomaly+detection+for+in-vehicle+networks" alt="Typing Animation" />
  </a>
</p>

---

## 🚀 About Me

PhD candidate in **Software Convergence** at **Soonchunhyang University** (BK21 Scholar, full funding), with **5+ years of production AI** and **6+ peer-reviewed SCI/IEEE publications**.

I build **LLM and agentic AI systems** end to end — multi-agent orchestration, RAG, fine-tuning, and alignment — and **resilient edge AI** for safety-critical automotive environments. Best Paper Award, IMIS-2024.

🎯 **Seeking:** Postdoc / Senior R&D roles in **Enterprise Agentic AI**, **Edge LLM Deployment**, and **Secure Autonomous Systems**.

🤝 **Open to collaborate on:** LLM fine-tuning & deployment · agentic AI applications · automotive AI security · edge AI in resource-constrained environments.

---

## 🛠️ Tech Stack

**LLM & Agentic AI**

![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![Hugging Face](https://img.shields.io/badge/Hugging_Face-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-1C3C3C?style=for-the-badge&logo=langgraph&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-000000?style=for-the-badge&logo=ollama&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-191919?style=for-the-badge&logo=anthropic&logoColor=white)

**Fine-Tuning & Alignment**

![PEFT](https://img.shields.io/badge/PEFT-5A29E4?style=for-the-badge)
![LoRA](https://img.shields.io/badge/LoRA-5A29E4?style=for-the-badge)
![QLoRA](https://img.shields.io/badge/QLoRA-5A29E4?style=for-the-badge)
![DPO](https://img.shields.io/badge/DPO-5A29E4?style=for-the-badge)
![PPO](https://img.shields.io/badge/PPO-5A29E4?style=for-the-badge)
![GRPO](https://img.shields.io/badge/GRPO-5A29E4?style=for-the-badge)

**Vector DB & RAG**

![pgvector](https://img.shields.io/badge/pgvector-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Weaviate](https://img.shields.io/badge/Weaviate-00C7B7?style=for-the-badge&logo=weaviate&logoColor=white)
![Pinecone](https://img.shields.io/badge/Pinecone-000000?style=for-the-badge&logo=pinecone&logoColor=white)

**MLOps & Deployment**

![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=amazonwebservices&logoColor=white)
![SageMaker](https://img.shields.io/badge/SageMaker-232F3E?style=for-the-badge&logo=amazonsagemaker&logoColor=white)
![ONNX](https://img.shields.io/badge/ONNX-005CED?style=for-the-badge&logo=onnx&logoColor=white)
![Weights & Biases](https://img.shields.io/badge/Weights_%26_Biases-FFBE00?style=for-the-badge&logo=weightsandbiases&logoColor=black)
![MLflow](https://img.shields.io/badge/MLflow-0194E2?style=for-the-badge&logo=mlflow&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-FCC624?style=for-the-badge&logo=linux&logoColor=black)
![Grafana](https://img.shields.io/badge/Grafana-F46800?style=for-the-badge&logo=grafana&logoColor=white)

**Languages**

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![C++](https://img.shields.io/badge/C%2B%2B-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white)

---

## 📌 Featured Projects

### 🧠 [Stratum-MoE](https://github.com/Arupreza/Stratum-MoE) — Async Multi-Agent System with MoE Routing
Router-dispatcher agent classifies user intent and dispatches to specialized sub-agents, with long-term memory backed by **pgvector**. Production-grade async orchestration via **LangGraph + asyncio**.
> `LangGraph` · `MoE Routing` · `pgvector` · `asyncio`

### 🔎 Agentic RAG + LLM Fine-Tuning &nbsp;·&nbsp; [RAG repo](https://github.com/Arupreza/Agentic-RAG-Tutorial) &nbsp;·&nbsp; [Fine-Tune repo](https://github.com/Arupreza/LLM-Fine-Tune)
RAG with tool-use, memory, and multi-step reasoning. Fine-tuned **LLaMA & Qwen** via **LoRA/QLoRA** and aligned with **DPO/PPO/GRPO**. Task-specialized Qwen2.5-7B experts quantized to **4-bit AWQ** (14 GB → 4 GB, **3.5× memory cut**); **pgvector** semantic cache (<100 ms p95 on hits); evaluated on **BEIR** (nDCG@10, Recall@100, citation accuracy).
> `RAG` · `LoRA/QLoRA` · `DPO/PPO/GRPO` · `AWQ` · `BEIR`

### 🚗 [UISS](https://github.com/Arupreza/UISS) — Unified Driving Safety & Security System
**3.3K-parameter** model on Raspberry Pi 4: **99% accuracy** at **20 ms** latency, no cloud dependency. First system to simultaneously distinguish aggressive driving, attacker-induced control manipulation, and CAN-bus attacks (DoS, Fuzzing, Replay, Spoofing) from raw signals. Validated on **22 real drivers** across gasoline (Kia) and electric (Tesla) vehicles.
> `Edge AI` · `Model Compression` · `CAN IDS` · `ONNX`

### 🛡️ [UIDS-II](https://github.com/Arupreza/UIDS-II) — Zero-Shot, Vehicle-Agnostic Intrusion Detection
**Zero-shot** IDS operating on any vehicle with no retraining or DBC files, via CAN timing-pattern fusion. Cross-vehicle transfer: gasoline→electric (Tesla, **92% F1**), gasoline→hybrid (Chevrolet, **94.4% F1**), cross-lab (**93–95% F1**) under unseen attacks.
> `Zero-Shot` · `Cross-Vehicle Transfer` · `CAN / CAN-FD`

---

## 📝 Selected Publications

1. M. R. Islam et al., "A Hybrid Approach to Universal Intrusion Detection Systems for Automotive Security," *Sensors*, 26(5):1489, 2026. [DOI](https://doi.org/10.3390/s26051489)
2. M. R. Islam et al., "Adaptive RNN Hyperparameter Tuning for Optimized IDS Across Platforms," *IEEE Open Journal of Vehicular Technology*, Early Access, 2025. [DOI](https://doi.org/10.1109/OJVT.2025.3547761)
3. M. R. Islam et al., "CF-AIDS: Comprehensive Frequency-Agnostic IDS on In-Vehicle Network," *IEEE Access*, vol. 11, 2023. [DOI](https://doi.org/10.1109/ACCESS.2023.3346943)
4. M. R. Islam et al., "CANPerFL: In-Vehicle IDS via Federated Knowledge Sharing," *Applied Sciences*, 13(11), 2023. [DOI](https://doi.org/10.3390/app13116369)

6+ peer-reviewed papers across SCI journals and IEEE conferences (also *Heliyon*, *Materials Science Forum*). Full list on [Google Scholar](https://scholar.google.com/citations?user=x54whxoAAAAJ&hl=en) · [ResearchGate](https://www.researchgate.net/profile/Md-Islam-1381).

---

## 🏆 Awards & Certifications

- **Best Paper Award** — IMIS-2024 ("Enhancing Road Safety with In-Vehicle Network Abnormal Driving Behavior Detection")
- **Brain Korea 21 (BK21) Scholar** — nationally competitive full research fellowship (MS + PhD)
- **Certifications** — LLM Engineering · Generative AI with LangChain & Hugging Face · End-to-End MLOps

---

## 🎓 Education

- **PhD, Software Convergence** — Soonchunhyang University, South Korea (Mar 2023 – Present), BK21 Scholar
- **MS, Mobility Convergence** — Soonchunhyang University, South Korea (2021 – 2023), GPA 4.3 / 4.5
- **BSc, Electrical & Electronic Engineering** — University of Asia Pacific, Bangladesh (2012 – 2016)

---

## 📊 GitHub Stats

<p align="center">
  <img height="165" src="https://github-readme-stats.vercel.app/api?username=Arupreza&show_icons=true&hide_border=true&count_private=true&title_color=1A73E8&icon_color=1A73E8" />
  <img height="165" src="https://github-readme-stats.vercel.app/api/top-langs/?username=Arupreza&layout=compact&hide_border=true&title_color=1A73E8" />
</p>

---

<h3 align="left">🌐 Connect with Me</h3>

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/arupreza)
[![Google Scholar](https://img.shields.io/badge/Google_Scholar-4285F4?style=for-the-badge&logo=googlescholar&logoColor=white)](https://scholar.google.com/citations?user=x54whxoAAAAJ&hl=en)
[![ResearchGate](https://img.shields.io/badge/ResearchGate-00CCBB?style=for-the-badge&logo=researchgate&logoColor=white)](https://www.researchgate.net/profile/Md-Islam-1381)
[![Email](https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:arupreza@sch.ac.kr)

---

<div align="center">
  <img src="https://raw.githubusercontent.com/Arupreza/Arupreza/main/depthwise-separable-convolution-animation-3x3-kernel.gif" alt="Depthwise Separable Convolution" width="361" style="vertical-align: middle; margin: 10px;" />
  <img src="https://raw.githubusercontent.com/Arupreza/Arupreza/main/Transformer.gif" alt="Transformer" width="450" style="vertical-align: middle; margin: 10px;" />
</div>

<h3 align="center">✨ "The best way to predict the future is to create it." ✨</h3>
