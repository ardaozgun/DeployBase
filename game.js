import { sdk } from "https://esm.sh/@farcaster/frame-sdk";
import { createConfig, connect, disconnect, getAccount, getChainId, switchChain, watchAccount } from "https://esm.sh/@wagmi/core@2.14.12";
import { injected } from "https://esm.sh/@wagmi/connectors@5.7.8";
import { base, baseSepolia } from "https://esm.sh/viem/chains@2.23.2";
import { http } from "https://esm.sh/viem@2.23.2";

const STORAGE_KEY = "base0km-counter";
const TARGET_CHAIN = baseSepolia;

const config = createConfig({
  chains: [baseSepolia, base],
  connectors: [injected()],
  transports: {
    [baseSepolia.id]: http(),
    [base.id]: http(),
  },
});

let counter = loadCounter();

const els = {
  counterValue: document.getElementById("counter-value"),
  walletStatus: document.getElementById("wallet-status"),
  chainHint: document.getElementById("chain-hint"),
  btnConnect: document.getElementById("btn-connect"),
  btnDisconnect: document.getElementById("btn-disconnect"),
  btnPlus: document.getElementById("btn-plus"),
  btnMinus: document.getElementById("btn-minus"),
  btnReset: document.getElementById("btn-reset"),
};

function loadCounter() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const n = Number.parseInt(raw ?? "0", 10);
  return Number.isFinite(n) ? n : 0;
}

function saveCounter() {
  localStorage.setItem(STORAGE_KEY, String(counter));
}

function renderCounter() {
  els.counterValue.textContent = String(counter);
}

function shortAddress(addr) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function updateWalletUI() {
  const account = getAccount(config);
  const chainId = getAccount(config).chainId;

  if (account.isConnected && account.address) {
    els.walletStatus.textContent = `Bağlı: ${shortAddress(account.address)}`;
    els.walletStatus.classList.add("connected");
    els.btnConnect.classList.add("hidden");
    els.btnDisconnect.classList.remove("hidden");
    const onTarget = chainId === TARGET_CHAIN.id;
    els.chainHint.textContent = onTarget
      ? `Ağ: ${TARGET_CHAIN.name}`
      : `${TARGET_CHAIN.name} ağına geçiliyor…`;
  } else {
    els.walletStatus.textContent = "Cüzdan bağlı değil";
    els.walletStatus.classList.remove("connected");
    els.btnConnect.classList.remove("hidden");
    els.btnDisconnect.classList.add("hidden");
    els.chainHint.textContent = TARGET_CHAIN.name;
  }
}

async function ensureBaseChain() {
  const chainId = getChainId(config);
  if (chainId === TARGET_CHAIN.id) return;
  try {
    await switchChain(config, { chainId: TARGET_CHAIN.id });
  } catch {
    /* kullanıcı reddedebilir */
  }
}

async function handleConnect() {
  try {
    await connect(config, { connector: injected(), chainId: TARGET_CHAIN.id });
    await ensureBaseChain();
  } catch (err) {
    els.walletStatus.textContent = err?.message?.slice(0, 80) ?? "Bağlantı hatası";
  }
  updateWalletUI();
}

async function handleDisconnect() {
  await disconnect(config);
  updateWalletUI();
}

function changeCounter(delta) {
  counter = Math.max(0, counter + delta);
  saveCounter();
  renderCounter();
}

function setupTouchControls() {
  const buttons = [
    [els.btnPlus, () => changeCounter(1)],
    [els.btnMinus, () => changeCounter(-1)],
    [els.btnReset, () => {
      counter = 0;
      saveCounter();
      renderCounter();
    }],
  ];

  for (const [btn, action] of buttons) {
    let lastTouch = 0;
    btn.addEventListener("click", (e) => {
      if (Date.now() - lastTouch < 400) return;
      action();
    });
    btn.addEventListener(
      "touchend",
      (e) => {
        e.preventDefault();
        lastTouch = Date.now();
        action();
      },
      { passive: false }
    );
  }
}

els.btnConnect.addEventListener("click", handleConnect);
els.btnDisconnect.addEventListener("click", handleDisconnect);

watchAccount(config, {
  onChange() {
    updateWalletUI();
    if (getAccount(config).isConnected) ensureBaseChain();
  },
});

setupTouchControls();
renderCounter();
updateWalletUI();

sdk.actions.ready();
