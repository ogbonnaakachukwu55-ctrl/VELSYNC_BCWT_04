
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

const nftNameInput = document.getElementById("nftName");
const nftDescriptionInput = document.getElementById("nftDescription");
const tokenURIInput = document.getElementById("tokenURI");


// ==========================================
// 3. WALLET VARIABLES
// ==========================================

let provider;
let signer;
let nftContract;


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


// ==========================================
// 6. NFT MINTING FUNCTION
// ==========================================

async function mintNFT() {

    if (!signer || !nftContract) {
        statusText.textContent = "Please connect your wallet first.";
        return;
    }

    const nftName = nftNameInput.value.trim();
    const nftDescription = nftDescriptionInput.value.trim();
    const tokenURI = tokenURIInput.value.trim();

    if (!nftName || !nftDescription || !tokenURI) {
        statusText.textContent = "Please fill in all NFT fields.";
        return;
    }

    try {
        statusText.textContent = "Please confirm the transaction in MetaMask...";

        const recipient = await signer.getAddress();

        const transaction = await nftContract.mintNFT(
            recipient,
            tokenURI
        );

        statusText.textContent = "Transaction submitted. Waiting for confirmation...";

        const receipt = await transaction.wait();

        statusText.textContent = "NFT minted successfully!";

        console.log("Transaction receipt:", receipt);

    } catch (error) {
        console.error(error);
        statusText.textContent = "NFT minting failed: " + error.message;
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
