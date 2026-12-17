const express = require("express");
const path = require("path");
const sharp = require("sharp");
const sass = require("sass");

console.log("Directorul fisierului (__dirname):", __dirname);
console.log("Calea fisierului (__filename):", __filename);
console.log("Directorul curent de lucru (process.cwd()):", process.cwd());
console.log("Sunt __dirname si process.cwd() identice?", __dirname === process.cwd());

const app = express();

const fs = require("fs");

let obGlobal = {
    obErori: null,
    folderScss: path.join(__dirname, "resurse", "scss"),
    folderCss: path.join(__dirname, "resurse", "css")
};


function compileazaScss(caleScss, caleCss) {

    try {
        const caleScssFinala = path.isAbsolute(caleScss)
            ? path.normalize(caleScss)
            : path.resolve(obGlobal.folderScss, caleScss);


        let caleCssFinala;
        if (caleCss === undefined || caleCss === null || caleCss.trim() === "") {

            const numeCss =
                path.basename(caleScssFinala, path.extname(caleScssFinala)) + ".css";

            caleCssFinala = path.join(obGlobal.folderCss, numeCss);
        }
        else {

            caleCssFinala = path.isAbsolute(caleCss)
                ? path.normalize(caleCss)
                : path.resolve(obGlobal.folderCss, caleCss);
        }
        if (!fs.existsSync(caleScssFinala)) {
            throw new Error(`Fisierul SCSS nu exista: ${caleScssFinala}`);
        }
        fs.mkdirSync(path.dirname(caleCssFinala), {
            recursive: true
        });
if (fs.existsSync(caleCssFinala)) {
    const caleRelativa = path.relative(
        obGlobal.folderCss,
        caleCssFinala
    );

    const esteInAfaraFolderCss =
        caleRelativa === ".." ||
        caleRelativa.startsWith(".." + path.sep) ||
        path.isAbsolute(caleRelativa);

    const caleBackup = path.join(
        __dirname,
        "backup",
        "resurse",
        "css",
        esteInAfaraFolderCss
            ? path.basename(caleCssFinala)
            : caleRelativa
    );

    try {
        fs.mkdirSync(path.dirname(caleBackup), {
            recursive: true
        });
        fs.copyFileSync(caleCssFinala, caleBackup);

        console.log(`[SCSS] Backup creat: ${caleBackup}`);

    }
    catch (eroareBackup) {
        console.error(
            `[SCSS] Eroare la copierea in backup: ${eroareBackup.message}`
        );

        return null;
    }
}
        const rezultat = sass.compile(caleScssFinala);
        fs.writeFileSync(caleCssFinala, rezultat.css, "utf8");
        console.log(`[SCSS] Compilare reusita: ${caleCssFinala}`);
        return caleCssFinala;
    }
    catch (eroare) {
        console.error("[SCSS] Eroare la compilare:", eroare.message);
        return null;
    }
}

function compileazaToateScss() {

    const fisiereScss = fs.readdirSync(obGlobal.folderScss, {
        withFileTypes: true
    });
    let numarCompilate = 0;
    for (const fisier of fisiereScss) {
        if (fisier.isFile() && path.extname(fisier.name) === ".scss") {
            console.log(`[SCSS] Compilare initiala: ${fisier.name}`);
            const rezultat = compileazaScss(fisier.name);
            if (rezultat !== null) {
                numarCompilate++;
            }
        }
    }
    console.log(`[SCSS] Compilare initiala terminata: ${numarCompilate} fisiere.`);
}

function urmaresteModificariScss() {
    try {
        fs.watch(obGlobal.folderScss, (eveniment, numeFisier) => {
            if (!numeFisier) {
                return;
            }
            const nume = numeFisier.toString();
            if (path.extname(nume).toLowerCase() !== ".scss") {
                return;
            }
            const caleFisier = path.join(
                obGlobal.folderScss,
                nume
            );
            if (!fs.existsSync(caleFisier)) {
                return;
            }
            if (!fs.statSync(caleFisier).isFile()) {
                return;
            }
            console.log(
                `[SCSS] Eveniment ${eveniment}: ${nume}`
            );
            compileazaScss(nume);

        });
        console.log("[SCSS] Monitorizarea fisierelor a pornit.");

    }
    catch (eroare) {
        console.error(
            "[SCSS] Eroare la monitorizarea folderului:",
            eroare.message
        );
    }
}

function verificaProprietatiDuplicate(textJSON) {

    const duplicate = [];
    let pozitie = 0;

    function ignoraSpatii() {
        while (pozitie < textJSON.length && /\s/.test(textJSON[pozitie])) {
            pozitie++;
        }
    }

    function citesteString() {
        const inceput = pozitie;
        pozitie++;

        while (pozitie < textJSON.length) {

            if (textJSON[pozitie] === "\\") {
                pozitie += 2;
                continue;
            }

            if (textJSON[pozitie] === '"') {
                pozitie++;
                return JSON.parse(textJSON.slice(inceput, pozitie));
            }

            pozitie++;
        }
    }

    function citesteObiect(cale) {
        pozitie++;
        ignoraSpatii();

        const proprietati = new Set();

        if (textJSON[pozitie] === "}") {
            pozitie++;
            return;
        }

        while (pozitie < textJSON.length) {
            ignoraSpatii();

            const cheie = citesteString();
            const caleCheie = `${cale}.${cheie}`;

            if (proprietati.has(cheie)) {
                duplicate.push(caleCheie);
            }
            else {
                proprietati.add(cheie);
            }

            ignoraSpatii();
            pozitie++;

            citesteValoare(caleCheie);

            ignoraSpatii();

            if (textJSON[pozitie] === ",") {
                pozitie++;
                continue;
            }

            if (textJSON[pozitie] === "}") {
                pozitie++;
                break;
            }
        }
    }

    function citesteVector(cale) {
        pozitie++;
        ignoraSpatii();

        if (textJSON[pozitie] === "]") {
            pozitie++;
            return;
        }

        let index = 0;

        while (pozitie < textJSON.length) {
            citesteValoare(`${cale}[${index}]`);
            index++;

            ignoraSpatii();

            if (textJSON[pozitie] === ",") {
                pozitie++;
                continue;
            }

            if (textJSON[pozitie] === "]") {
                pozitie++;
                break;
            }
        }
    }

    function citesteValoare(cale) {
        ignoraSpatii();

        const caracter = textJSON[pozitie];

        if (caracter === "{") {
            citesteObiect(cale);
        }
        else if (caracter === "[") {
            citesteVector(cale);
        }
        else if (caracter === '"') {
            citesteString();
        }
        else {
            while (
                pozitie < textJSON.length &&
                !/[,}\]\s]/.test(textJSON[pozitie])
            ) {
                pozitie++;
            }
        }
    }

    citesteValoare("$");

    return duplicate;
}


function verificaIdentificatoriDuplicati(infoErori) {

    const eroriDupaIdentificator = new Map();

    infoErori.forEach((eroare) => {

        if (
            eroare === null ||
            typeof eroare !== "object" ||
            Array.isArray(eroare)
        ) {
            return;
        }

        const identificator = eroare.identificator;

        if (identificator === undefined || identificator === null) {
            return;
        }

        if (!eroriDupaIdentificator.has(identificator)) {
            eroriDupaIdentificator.set(identificator, []);
        }

        eroriDupaIdentificator.get(identificator).push(eroare);
    });

    let duplicateGasite = false;

    for (const [identificator, erori] of eroriDupaIdentificator) {

        if (erori.length > 1) {

            duplicateGasite = true;

            console.error(
                `[ERORI] Identificatorul ${identificator} este folosit de ${erori.length} erori:`
            );

            erori.forEach((eroare, index) => {

                const detaliiEroare = Object.fromEntries(
                    Object.entries(eroare).filter(
                        ([proprietate]) => proprietate !== "identificator"
                    )
                );

                console.error(`Eroarea ${index + 1}:`);
                console.error(JSON.stringify(detaliiEroare, null, 2));
            });
        }
    }

    return !duplicateGasite;
}

function verificaDateErori() {

    const caleFisierErori = path.join(__dirname, "erori.json");

    if (!fs.existsSync(caleFisierErori)) {
        console.error("[ERORI] Fisierul erori.json nu exista!");
        console.error("[ERORI] Creeaza fisierul in radacina proiectului.");
        process.exit(1);
    }

let continutFisier;
let dateErori;

try {
    continutFisier = fs.readFileSync(caleFisierErori, "utf8");
    dateErori = JSON.parse(continutFisier);
}
catch (eroare) {
    console.error("[ERORI] Fisierul erori.json nu contine JSON valid.");
    console.error("[ERORI] Detalii:", eroare.message);
    process.exit(1);
}

const proprietatiDuplicate = verificaProprietatiDuplicate(continutFisier);

if (proprietatiDuplicate.length > 0) {

    console.error("[ERORI] Au fost detectate proprietati duplicate:");

    proprietatiDuplicate.forEach((cale) => {
        console.error(`- Proprietate duplicata: ${cale}`);
    });

    process.exit(1);
}

    let probleme = [];

    if (
        dateErori === null ||
        typeof dateErori !== "object" ||
        Array.isArray(dateErori)
    ) {
        console.error("[ERORI] Continutul JSON trebuie sa fie un obiect.");
        process.exit(1);
    }
    const proprietatiNecesare = [
        "info_erori",
        "cale_baza",
        "eroare_default"
    ];

    proprietatiNecesare.forEach((proprietate) => {
        if (!Object.prototype.hasOwnProperty.call(dateErori, proprietate)) {
            probleme.push(`Lipseste proprietatea "${proprietate}".`);
        }
    });

    if (probleme.length > 0) {
        probleme.forEach(problema => console.error("[ERORI]", problema));
        process.exit(1);
    }

    if (!Array.isArray(dateErori.info_erori)) {
        probleme.push('Proprietatea "info_erori" trebuie sa fie un vector.');
    }
    if (
        typeof dateErori.cale_baza !== "string" ||
        dateErori.cale_baza.trim() === ""
    ) {
        probleme.push('Proprietatea "cale_baza" trebuie sa contina o cale valida.');
    }

    if (
        dateErori.eroare_default === null ||
        typeof dateErori.eroare_default !== "object" ||
        Array.isArray(dateErori.eroare_default)
    ) {
        probleme.push('Proprietatea "eroare_default" trebuie sa fie un obiect.');
    }

    if (probleme.length > 0) {
        probleme.forEach(problema => console.error("[ERORI]", problema));
        process.exit(1);
    }
    if (!verificaIdentificatoriDuplicati(dateErori.info_erori)) {
    console.error("[ERORI] Fiecare eroare trebuie sa aiba un identificator unic.");
    process.exit(1);
    }
    const proprietatiDefault = ["titlu", "text", "imagine"];

    proprietatiDefault.forEach((proprietate) => {
        if (
            !Object.prototype.hasOwnProperty.call(dateErori.eroare_default, proprietate) ||
            typeof dateErori.eroare_default[proprietate] !== "string" ||
            dateErori.eroare_default[proprietate].trim() === ""
        ) {
            probleme.push(
                `Proprietatea "${proprietate}" lipseste sau este invalida in eroare_default.`
            );
        }
    });

    if (probleme.length > 0) {
        probleme.forEach(problema => console.error("[ERORI]", problema));
        process.exit(1);
    }

    const caleAbsolutaBaza = path.resolve(__dirname, dateErori.cale_baza);

    let folderValid = false;

    try {
        folderValid = fs.statSync(caleAbsolutaBaza).isDirectory();
    }
    catch (eroare) {
        folderValid = false;
    }

    if (!folderValid) {
        console.error(
            `[ERORI] Folderul imaginilor nu exista sau nu este director: ${caleAbsolutaBaza}`
        );
        process.exit(1);
    }

    const imaginiDeVerificat = [
        {
            nume: "eroarea implicita",
            imagine: dateErori.eroare_default.imagine
        }
    ];

    dateErori.info_erori.forEach((eroare, index) => {

        if (
            eroare === null ||
            typeof eroare !== "object" ||
            Array.isArray(eroare)
        ) {
            probleme.push(`Elementul de la pozitia ${index} din info_erori nu este un obiect valid.`);
            return;
        }

        imaginiDeVerificat.push({
            nume: `eroarea de la pozitia ${index} (ID: ${eroare.identificator})`,
            imagine: eroare.imagine
        });
    });

    const imaginiFolosite = new Map();

    imaginiDeVerificat.forEach((eroare) => {

        if (
            typeof eroare.imagine !== "string" ||
            eroare.imagine.trim() === ""
        ) {
            probleme.push(`Imaginea pentru ${eroare.nume} lipseste sau este invalida.`);
            return;
        }

        const caleImagine = path.resolve(caleAbsolutaBaza, eroare.imagine);

        if (
            !caleImagine.startsWith(caleAbsolutaBaza + path.sep)
        ) {
            probleme.push(`Calea imaginii pentru ${eroare.nume} iese din folderul cale_baza.`);
            return;
        }

        if (imaginiFolosite.has(caleImagine)) {
            probleme.push(
                `Imagine duplicata: ${caleImagine} este folosita pentru ${imaginiFolosite.get(caleImagine)} si ${eroare.nume}.`
            );
        }
        else {
            imaginiFolosite.set(caleImagine, eroare.nume);
        }

        try {
            if (!fs.statSync(caleImagine).isFile()) {
                probleme.push(`Imaginea pentru ${eroare.nume} nu este un fisier: ${caleImagine}`);
            }
        }
        catch (eroareFs) {
            probleme.push(`Imaginea pentru ${eroare.nume} nu exista: ${caleImagine}`);
        }
    });


    if (probleme.length > 0) {
        probleme.forEach(problema => console.error("[ERORI]", problema));
        console.error("[ERORI] Corecteaza problemele din erori.json si reporneste serverul.");
        process.exit(1);
    }

    console.log("Fisierul erori.json a fost verificat cu succes!");
}

function initErori() {
    const continutFisier = fs.readFileSync(
        path.join(__dirname, "erori.json"),
        "utf8"
    );


    const dateErori = JSON.parse(continutFisier);
    const caleAbsolutaBaza = path.join(__dirname, dateErori.cale_baza);

    dateErori.cale_baza = caleAbsolutaBaza;

    dateErori.eroare_default.imagine = path.join(
        caleAbsolutaBaza,
        dateErori.eroare_default.imagine
    );

    dateErori.info_erori.forEach((eroare) => {
        eroare.imagine = path.join(caleAbsolutaBaza, eroare.imagine);
    });

    obGlobal.obErori = dateErori;
}

function afisareEroare(res, identificator, titlu, text, imagine) {

    let eroareSelectata;

    if (identificator !== undefined && identificator !== null) {
        eroareSelectata = obGlobal.obErori.info_erori.find(
            (eroare) => eroare.identificator === identificator
        );
    }


    if (!eroareSelectata) {
        eroareSelectata = obGlobal.obErori.eroare_default;
    }

    const imagineURL = imagine !== undefined
        ? imagine
        : "/" + path.relative(__dirname, eroareSelectata.imagine)
            .split(path.sep)
            .join("/");

    let codStatus = 200;

    if (identificator !== undefined &&
        identificator !== null &&
        obGlobal.obErori.info_erori.includes(eroareSelectata) &&
        eroareSelectata.status === true) {

        codStatus = identificator;
    }

    res.status(codStatus).render("pagini/eroare", {
        titlu: titlu !== undefined ? titlu : eroareSelectata.titlu,
        text: text !== undefined ? text : eroareSelectata.text,
        imagine: imagineURL
    });
}
verificaDateErori();
initErori();


app.set("view engine", "ejs");

app.use((req, res, next) => {

    const extensieFisier = path.extname(req.path).toLowerCase();

    if (extensieFisier === ".ejs") {
        return afisareEroare(res, 400);
    }

    next();
});
app.use("/resurse", (req, res, next) => {

    const caleResurse = path.join(__dirname, "resurse");

    const caleSolicitata = path.resolve(caleResurse, "." + req.path);

    const esteInResurse =
        caleSolicitata === caleResurse ||
        caleSolicitata.startsWith(caleResurse + path.sep);

    if (!esteInResurse) {
        return next();
    }

    fs.stat(caleSolicitata, (eroare, dateFisier) => {

        if (!eroare && dateFisier.isDirectory()) {
            return afisareEroare(res, 403);
        }

        next();
    });
});
app.use("/resurse", express.static(path.join(__dirname, "resurse")));

//  Generarea variantelor pentru galeria foto
async function genereazaImaginiGalerie() {

    const caleJson = path.join(__dirname, "galerie.json");

    const dateGalerie = JSON.parse(
        fs.readFileSync(caleJson, "utf8")
    );

    const caleBaza = path.join(__dirname, dateGalerie.cale_galerie);

    const dimensiuni = [
        { folder: "mare", latime: 480, inaltime: 320 },
        { folder: "mediu", latime: 320, inaltime: 213 },
        { folder: "mic", latime: 200, inaltime: 133 }
    ];

    const minutCurent = new Date().getMinutes();
    const sfertOraCurent = Math.floor(minutCurent / 15) + 1;

    // Selectam imaginile pentru sfertul de ora curent
    const imaginiSelectate = dateGalerie.imagini
        .filter(imagine => Number(imagine.sfert_ora) === sfertOraCurent)
        .slice(0, 10);

    const imaginiRezultat = [];

    for (const imagine of imaginiSelectate) {

        const caleOriginala = path.resolve(caleBaza, imagine.cale_imagine);

        if (!caleOriginala.startsWith(caleBaza + path.sep)) {
            throw new Error("Cale invalida pentru imaginea: " + imagine.cale_imagine);
        }

        if (!fs.existsSync(caleOriginala)) {
            throw new Error("Imagine inexistenta: " + caleOriginala);
        }

        const numeImagine = path.parse(imagine.cale_imagine).name;

        const varianteURL = {};

        for (const dim of dimensiuni) {

            const director = path.join(caleBaza, dim.folder);

            // Cream directorul daca nu exista
            fs.mkdirSync(director, { recursive: true });

            const fisierRezultat = path.join(
                director,
                numeImagine + ".jpg"
            );

            // Generam imaginea numai daca nu exista deja
            if (!fs.existsSync(fisierRezultat)) {

                await sharp(caleOriginala)
                    .resize(dim.latime, dim.inaltime, {
                        fit: "cover",
                        position: "centre"
                    })
                    .jpeg({ quality: 85 })
                    .toFile(fisierRezultat);

                console.log(`[GALERIE] Generata: ${dim.folder}/${numeImagine}.jpg`);
            }

            varianteURL["cale_" + dim.folder] =
                "/" + dateGalerie.cale_galerie + "/" +
                dim.folder + "/" + numeImagine + ".jpg";
        }

        imaginiRezultat.push({
            ...imagine,
            ...varianteURL
        });
    }

    console.log(`[GALERIE] Sfertul ${sfertOraCurent}: ${imaginiRezultat.length} imagini selectate.`);

    return imaginiRezultat;
}

app.get(["/", "/index", "/home"], async (req, res) => {

    try {
        const imaginiGalerie = await genereazaImaginiGalerie();

        res.render("pagini/index", {
            ipUtilizator: req.ip.replace(/^::ffff:/, ""),
            imaginiGalerie: imaginiGalerie
        });

    }
    catch (eroare) {
        console.error("[GALERIE] Eroare la pregatirea galeriei:", eroare);
        afisareEroare(res);
    }
});

// Pagina dedicata galeriei
app.get("/galerie", async (req, res) => {

    try {
        const imaginiGalerie = await genereazaImaginiGalerie();

        res.render("pagini/galerie", {
            imaginiGalerie: imaginiGalerie
        });

    } catch (eroare) {
        console.error("[GALERIE] Eroare:", eroare);
        afisareEroare(res);
    }
});

app.get("/favicon.ico", (req, res) => {
    res.sendFile(path.join(__dirname, "resurse", "ico", "favicon.ico"));
});

// Bonus D - Eroare 405: metoda HTTP nu este permisa
app.all("/despre-noi", (req, res, next) => {

    if (req.method === "GET" || req.method === "HEAD") {
        return next();
    }

    res.set("Allow", "GET, HEAD");
    afisareEroare(res, 405);
});

// Bonus D - Eroare 410: catalog retras definitiv
app.get("/catalog/editie-2025", (req, res) => {
    afisareEroare(res, 410);
});

app.get("/*", (req, res) => {
    const numePagina = req.params[0];
    res.render(`pagini/${numePagina}`, function(eroare, rezultatRandare) {
        if (eroare) {
            if (eroare.message.startsWith("Failed to lookup view")) {
                afisareEroare(res, 404);
            }
            else {
                console.error(eroare);
                afisareEroare(res);
            }
        }
        else {
            res.send(rezultatRandare);
        }

    });
});

const PORT = 8080;

const vect_foldere = ["temp", "logs", "backup", "fisiere_uploadate"];

for (const numeFolder of vect_foldere) {
    const caleFolder = path.join(__dirname, numeFolder);
    if (!fs.existsSync(caleFolder)) {
        fs.mkdirSync(caleFolder);
        console.log(`Folder creat: ${numeFolder}`);
    }
    else {
        console.log(`Folderul exista deja: ${numeFolder}`);
    }
}


compileazaToateScss();
urmaresteModificariScss();
app.listen(PORT, () => {
    console.log(`Functioneaza`);
});

