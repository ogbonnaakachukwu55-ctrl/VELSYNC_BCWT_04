
// ==========================================
// 1. SMART CONTRACT INFORMATION
// ==========================================

const contractAddress = "0x5E0fFF9D9A54d1Bd55818638d3Af23a09e83477D";

const contractABI = [
    "function mintNFT(address recipient, string tokenURI)",
    "function ownerOf(uint256 tokenId) view returns (address)",
    "function tokenURI(uint256 tokenId) view returns (string)",
    "function name() view returns (string)",
    "function symbol() view returns (string)"
];


// ==========================================
// 2. SELECT HTML ELEMENTS
// ==========================================

const connectButton = document.getElementById("connectButton");
const walletAddress = document.getElementById("walletAddress");
const mintButton = document.getElementById("mintButton");
const statusText = document.getElementById("status");

const tokenURIInput = document.getElementById("tokenURI");
const checkMetadataButton = document.getElementById("checkMetadataButton");


// ==========================================
// 3. WALLET VARIABLES
// ==========================================

let provider;
let signer;
let nftContract;
let verifiedTokenURI = "";

const mintedURIsStorageKey = "velsyncMintedTokenURIs";

const mintedTokenURIs = new Set(
    JSON.parse(localStorage.getItem(mintedURIsStorageKey) || "[]")
);

let mintInProgress = false;

// ==========================================
// 4. CONNECT WALLET FUNCTION
// ==========================================

async function connectWallet() {

    if (!window.ethereum) {
        statusText.textContent = "MetaMask is not installed. Please install MetaMask.";
        return;
    }

    try {
        statusText.textContent = "Connecting to MetaMask...";

        provider = new ethers.BrowserProvider(window.ethereum);

        await provider.send("eth_requestAccounts", []);

        const network = await provider.getNetwork();

        if (network.chainId !== 11155111n) {
            statusText.textContent = "Please switch your wallet to the Sepolia testnet.";
            signer = null;
            nftContract = null;
            return;
        }

        signer = await provider.getSigner();

        nftContract = new ethers.Contract(
            contractAddress,
            contractABI,
            signer
        );

        const address = await signer.getAddress();

        walletAddress.textContent = "Connected Wallet: " + address;

        statusText.textContent = "Wallet connected successfully!";

    } catch (error) {
        console.error(error);
        statusText.textContent = "Wallet connection failed: " + error.message;
    }
}


// ==========================================
// 5. CONNECT BUTTON EVENT
// ==========================================

connectButton.addEventListener("click", connectWallet);

async function checkMetadata() {
    const tokenURI = tokenURIInput.value.trim();

    verifiedTokenURI = "";
    mintButton.disabled = true;

    if (!tokenURI) {
        statusText.textContent = "Paste a metadata URL first.";
        return;
    }

    if (mintedTokenURIs.has(tokenURI)) {
    statusText.textContent =
        "This browser already recorded a successful mint for this metadata URL. Use a new metadata file.";
    return;
}
    
    let metadataURL;

    try {
        metadataURL = new URL(tokenURI);
    } catch {
        statusText.textContent = "That is not a valid web address.";
        return;
    }

    if (metadataURL.protocol !== "https:") {
        statusText.textContent = "Use an HTTPS metadata URL.";
        return;
    }

    checkMetadataButton.disabled = true;
    statusText.textContent = "Checking the metadata file...";

    try {
        const response = await fetch(metadataURL.href, { cache: "no-store" });

        if (!response.ok) {
            throw new Error(`The server returned ${response.status}.`);
        }

        const metadata = await response.json();

        if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
            throw new Error("The URL did not return a JSON metadata object.");
        }

        if (typeof metadata.name !== "string" || !metadata.name.trim()) {
            throw new Error('The metadata needs a non-empty "name".');
        }

        if (typeof metadata.description !== "string" || !metadata.description.trim()) {
            throw new Error('The metadata needs a non-empty "description".');
        }

        verifiedTokenURI = tokenURI;
        mintButton.disabled = false;
        statusText.textContent = `Metadata verified: "${metadata.name}". You may now mint one NFT.`;

    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error.";
        statusText.textContent = "Metadata check failed: " + message;

    } finally {
        checkMetadataButton.disabled = false;
    }
}

checkMetadataButton.addEventListener("click", checkMetadata);

tokenURIInput.addEventListener("input", () => {
    verifiedTokenURI = "";
    mintButton.disabled = true;
    statusText.textContent = "URL changed. Check the metadata again before minting.";
});

// ==========================================
// 6. NFT MINTING FUNCTION
// ==========================================

async function mintNFT() {

    if (!signer || !nftContract) {
        statusText.textContent = "Please connect your wallet first.";
        return;
    }

    const tokenURI = tokenURIInput.value.trim();

if (!tokenURI) {
    statusText.textContent = "Paste a verified NFT metadata URL first.";
    return;
}

if (tokenURI !== verifiedTokenURI) {
    statusText.textContent = "Check this exact metadata URL before minting.";
    return;
}

if (mintInProgress) {
    statusText.textContent = "A mint transaction is already in progress.";
    return;
}

mintInProgress = true;
mintButton.disabled = true;
checkMetadataButton.disabled = true;

let mintSucceeded = false;   
    
    try {
        statusText.textContent = "Please confirm the transaction in MetaMask...";

        const recipient = await signer.getAddress();

        const transaction = await nftContract.mintNFT(
            recipient,
            tokenURI
        );

        statusText.textContent = "Transaction submitted. Waiting for confirmation...";

        const receipt = await transaction.wait();

        mintSucceeded = true;

mintedTokenURIs.add(tokenURI);

localStorage.setItem(
    mintedURIsStorageKey,
    JSON.stringify([...mintedTokenURIs])
);

statusText.textContent =
    "NFT minted successfully. Transaction hash: " + transaction.hash;

        console.log("Transaction receipt:", receipt);

    } catch (error) {
        console.error(error);
        statusText.textContent = "NFT minting failed: " + error.message;
    }

    finally {
    mintInProgress = false;
    checkMetadataButton.disabled = false;

    if (!mintSucceeded && tokenURI === verifiedTokenURI) {
        mintButton.disabled = false;
    }
}
}


// ==========================================
// 7. MINT BUTTON EVENT
// ==========================================

mintButton.addEventListener("click", mintNFT);


// ==========================================
// 8. DETECT WALLET ACCOUNT CHANGES
// ==========================================

if (window.ethereum) {

    window.ethereum.on("accountsChanged", async (accounts) => {

        if (accounts.length === 0) {
            signer = null;
            nftContract = null;

            walletAddress.textContent = "Wallet not connected";
            statusText.textContent = "Please connect your wallet.";

            return;
        }

        try {
            signer = await provider.getSigner();

            nftContract = new ethers.Contract(
                contractAddress,
                contractABI,
                signer
            );

            const address = await signer.getAddress();

            walletAddress.textContent = "Connected Wallet: " + address;

            statusText.textContent = "Wallet account updated successfully!";

        } catch (error) {
            console.error(error);
            statusText.textContent = "Could not update wallet account.";
        }

    });

    window.ethereum.on("chainChanged", () => {
        window.location.reload();
    });

}
