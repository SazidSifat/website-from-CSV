const fs = require("fs-extra");
const path = require("path");
const csv = require("csv-parser");
const { exec } = require("child_process");
const util = require("util");

const execPromise = util.promisify(exec);

const websites = [];
const results = { success: [], failed: [] };

fs.createReadStream("websites.csv")
    .pipe(csv())
    .on("data", (row) => {
        websites.push(row);
    })
    .on("end", async () => {
        console.log("CSV file successfully processed\n");

        // Clean build dir
        await fs.remove("build");
        await fs.ensureDir("build");

        for (let i = 0; i < websites.length; i++) {
            const site = websites[i];
            await generateWebsite(site, i + 1, websites.length);
        }

        console.log("\n All tasks completed!");
    });

async function generateWebsite(siteData, index, total) {
    const { domain, title, description, phone, address } = siteData;
    const sitePath = path.join("build", domain);

    console.log(`\n[${index}/${total}] Generating website for ${domain}...`);

    try {
        await fs.copy("template", sitePath);

        // Paths
        const heroPath = path.join(sitePath, "src", "components", "Hero.js");
        const contactPath = path.join(sitePath, "src", "components", "Contact.js");
        const appPath = path.join(sitePath, "src", "App.js");
        const indexPath = path.join(sitePath, "public", "index.html");

        // Hero.js
        console.log("* Processing Hero.js");
        let heroContent = await fs.readFile(heroPath, "utf-8");
        heroContent = heroContent.replace(
            /\[\[\s*([^|\]]+)(?:\s*\|\s*[^|\]]+)*\s*\]\]/g,
            (match) => {
                const options = match
                    .replace(/\[\[|\]\]/g, "")
                    .split("|")
                    .map((opt) => opt.trim());
                return options[Math.floor(Math.random() * options.length)];
            }
        );
        await fs.writeFile(heroPath, heroContent);

        // Contact.js
        console.log("* Processing Contact.js");
        let contactContent = await fs.readFile(contactPath, "utf-8");
        contactContent = contactContent
            .replace(/\{\{\s*phone\s*\}\}/g, phone)
            .replace(/\{\{\s*address\s*\}\}/g, address);
        await fs.writeFile(contactPath, contactContent);

        // App.js
        console.log("* Updating App.js");
        let appContent = await fs.readFile(appPath, "utf-8");
        appContent = appContent
            .replace(/\{\{\s*title\s*\}\}/g, title)
            .replace(/\{\{\s*description\s*\}\}/g, description);
        await fs.writeFile(appPath, appContent);

        // index.html
        console.log("* Updating index.html");
        let indexContent = await fs.readFile(indexPath, "utf-8");
        indexContent = indexContent.replace(
            /<title>.*?<\/title>/,
            `<title>${title}</title>`
        );
        await fs.writeFile(indexPath, indexContent);

        // Install deps & build
        console.log("* Installing dependencies...");
        await execPromise("npm i", { cwd: sitePath });

        console.log(`   ✅ ${domain} generated successfully!`);
        results.success.push(domain);
    } catch (error) {
        console.error(`Error generating ${domain}:`, error.message);
        results.failed.push(domain);
    }
}
