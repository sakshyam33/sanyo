"""Seed PaperNest with a realistic demo catalog, accounts and order history.

Usage:
    python manage.py seed_demo
    python manage.py seed_demo --no-orders

The command is idempotent for catalog data: existing products are left alone so
administrator edits are never overwritten. Demo orders are only created once.
"""

import io
import random
import secrets
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.files.base import ContentFile, File
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw, ImageFont

from accounts.models import Address, User
from cart.constants import FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE
from catalog.models import Category, Product, ProductImage
from inventory.models import InventoryTransaction
from orders.models import Order, OrderItem, OrderStatusHistory

SEED_ASSETS = Path(settings.BASE_DIR) / "seed_assets"

CATEGORIES = [
    ("Writing Instruments", "writing-instruments", "Pens, pencils and the tools that make words flow.", 1),
    ("Notebooks & Journals", "notebooks-journals", "Paper companions for plans, sketches and daydreams.", 2),
    ("Art & Craft", "art-craft", "Colour, texture and supplies for making something by hand.", 3),
    ("Office Supplies", "office-supplies", "Quietly dependable essentials for a well-run desk.", 4),
    ("School Supplies", "school-supplies", "Everything for classrooms, study sessions and fresh starts.", 5),
    ("Paper Products", "paper-products", "Beautiful paper for notes, letters and thoughtful wrapping.", 6),
    ("Desk Accessories", "desk-accessories", "Small objects that make a workspace feel considered.", 7),
]

PRODUCTS = [
    {
        "name": "Forest Fountain Pen",
        "slug": "forest-fountain-pen",
        "sku": "PN-WR-001",
        "category": "writing-instruments",
        "brand": "Cedar & Ink",
        "price": "32.00",
        "compare": "38.00",
        "cost": "14.00",
        "stock": 42,
        "min": 8,
        "featured": True,
        "sold": 128,
        "short": "A balanced brass-nib fountain pen in deep forest green.",
        "description": "A pen for slow mornings and long letters. The Forest Fountain Pen pairs a warm resin barrel with a smooth-writing brass nib and a reassuring weight in the hand. Each pen arrives in a reusable cotton sleeve with two ink cartridges.",
        "specs": {
            "Nib": "Medium stainless steel, brass finish",
            "Barrel": "Plant-based resin",
            "Length": "138 mm",
            "Refill": "Standard international cartridges",
            "Included": "2 ink cartridges, cotton sleeve",
        },
    },
    {
        "name": "Oakwood Ballpoint Pen Set",
        "slug": "oakwood-ballpoint-set",
        "sku": "PN-WR-002",
        "category": "writing-instruments",
        "brand": "PaperNest Studio",
        "price": "18.50",
        "compare": "22.00",
        "cost": "8.00",
        "stock": 65,
        "min": 10,
        "sold": 84,
        "short": "Three smooth ballpoints with solid oak barrels.",
        "description": "A trio of everyday pens turned from solid oak, each with a different tone of natural grain. The low-viscosity black ink glides across the page, and the push-button mechanism is satisfyingly quiet.",
        "specs": {
            "Pack": "3 pens",
            "Barrel": "Solid oak",
            "Ink": "Black, low-viscosity",
            "Refillable": "Yes, standard Parker-style refill",
        },
    },
    {
        "name": "Sakura Gel Pen Set",
        "slug": "sakura-gel-pens",
        "sku": "PN-WR-003",
        "category": "writing-instruments",
        "brand": "Sakura",
        "price": "12.00",
        "cost": "4.80",
        "stock": 8,
        "min": 12,
        "sold": 210,
        "short": "Six fine-tip gel pens in soft botanical shades.",
        "description": "Fine 0.5 mm tips, quick-drying pigment ink and a palette inspired by a spring garden. Ideal for bullet journals, colour-coded notes and lettering.",
        "specs": {
            "Tip": "0.5 mm",
            "Ink": "Pigment gel, quick-drying",
            "Colours": "Sakura pink, moss, iris, sky, clay, charcoal",
            "Pack": "6 pens",
        },
    },
    {
        "name": "Graphite Drawing Pencils",
        "slug": "graphite-drawing-pencils",
        "sku": "PN-WR-004",
        "category": "writing-instruments",
        "brand": "Derwent",
        "price": "14.50",
        "cost": "6.00",
        "stock": 55,
        "min": 10,
        "sold": 96,
        "short": "Twelve grades of graphite for soft shading to crisp detail.",
        "description": "A carefully graded set from 6B to 5H, made with sustainably sourced cedar. The hexagonal barrels sit comfortably in the hand and sharpen cleanly.",
        "specs": {
            "Grades": "6B, 5B, 4B, 3B, 2B, B, HB, H, 2H, 3H, 4H, 5H",
            "Wood": "FSC-certified cedar",
            "Pack": "12 pencils",
        },
    },
    {
        "name": "Dual-Tip Brush Marker Set",
        "slug": "brush-marker-set",
        "sku": "PN-WR-005",
        "category": "writing-instruments",
        "brand": "Tombow",
        "price": "28.00",
        "compare": "34.00",
        "cost": "12.50",
        "stock": 0,
        "min": 8,
        "featured": True,
        "sold": 174,
        "short": "Twenty-four blendable colours with brush and fine tips.",
        "description": "Water-based, blendable ink in a curated palette of earthy brights. The flexible brush tip handles expressive lettering while the fine tip is made for detail work.",
        "specs": {
            "Colours": "24",
            "Tips": "Brush and 0.8 mm fine tip",
            "Ink": "Water-based, blendable",
            "Storage": "Fold-out display case",
        },
    },
    {
        "name": "Pastel Highlighter Set",
        "slug": "pastel-highlighters",
        "sku": "PN-WR-006",
        "category": "writing-instruments",
        "brand": "Stabilo",
        "price": "9.50",
        "cost": "3.20",
        "stock": 120,
        "min": 15,
        "sold": 265,
        "short": "Five gentle highlighters that never overpower the page.",
        "description": "Soft pastel inks with a chisel tip for broad strokes or fine underlines. The ink dries quickly and remains easy to read through.",
        "specs": {
            "Tip": "Chisel",
            "Colours": "Butter, blush, sage, sky, lilac",
            "Pack": "5 highlighters",
        },
    },
    {
        "name": "Linen-Bound Journal, Sage",
        "slug": "linen-journal-sage",
        "sku": "PN-NB-001",
        "category": "notebooks-journals",
        "brand": "PaperNest Atelier",
        "price": "24.00",
        "compare": "29.00",
        "cost": "9.50",
        "stock": 38,
        "min": 6,
        "featured": True,
        "sold": 142,
        "short": "A cloth-bound journal with 192 pages of warm ivory paper.",
        "description": "Our signature journal is wrapped in sage linen and finished with a blind-embossed leaf. Inside, 120 gsm ivory paper handles fountain pen, pencil and light watercolour without ghosting.",
        "specs": {
            "Pages": "192, ruled",
            "Paper": "120 gsm ivory",
            "Size": "A5 (148 × 210 mm)",
            "Binding": "Lay-flat thread-sewn",
            "Extras": "Ribbon marker, elastic closure, back pocket",
        },
    },
    {
        "name": "Dot Grid Notebook, Terracotta",
        "slug": "dot-grid-notebook",
        "sku": "PN-NB-002",
        "category": "notebooks-journals",
        "brand": "PaperNest Atelier",
        "price": "16.00",
        "cost": "6.00",
        "stock": 6,
        "min": 10,
        "sold": 118,
        "short": "A flexible dot-grid notebook for lists, layouts and sketches.",
        "description": "A lighter everyday notebook with a soft-touch terracotta cover and 5 mm dot grid. The lay-flat binding makes it easy to work across a spread.",
        "specs": {
            "Pages": "128, dot grid",
            "Paper": "100 gsm",
            "Size": "A5",
            "Binding": "Lay-flat",
        },
    },
    {
        "name": "Weekly Desk Planner 2026",
        "slug": "weekly-desk-planner",
        "sku": "PN-NB-003",
        "category": "notebooks-journals",
        "brand": "PaperNest Studio",
        "price": "22.00",
        "cost": "8.00",
        "stock": 44,
        "min": 8,
        "featured": True,
        "sold": 77,
        "short": "An undated weekly planner for a calmer, clearer desk.",
        "description": "Undated weekly spreads, a generous notes column and monthly reflection pages. Printed on cream paper with a wire-o binding that lies perfectly flat.",
        "specs": {
            "Format": "Undated, 52 weeks",
            "Size": "B5 (176 × 250 mm)",
            "Pages": "144",
            "Binding": "Gold wire-o",
        },
    },
    {
        "name": "Kraft Pocket Notebooks (3-Pack)",
        "slug": "kraft-pocket-notebooks",
        "sku": "PN-NB-004",
        "category": "notebooks-journals",
        "brand": "Field Notes",
        "price": "11.00",
        "cost": "3.80",
        "stock": 90,
        "min": 15,
        "sold": 190,
        "short": "Three pocket-sized notebooks for ideas on the move.",
        "description": "Sturdy kraft covers, rounded corners and 48 pages of smooth paper. Small enough for a coat pocket, tough enough for a bag.",
        "specs": {
            "Pack": "3 notebooks",
            "Pages": "48, ruled",
            "Size": "A6 (105 × 148 mm)",
            "Cover": "Recycled kraft board",
        },
    },
    {
        "name": "Hardcover Sketchbook A4",
        "slug": "hardcover-sketchbook",
        "sku": "PN-NB-005",
        "category": "notebooks-journals",
        "brand": "Moleskine",
        "price": "19.50",
        "cost": "7.50",
        "stock": 27,
        "min": 6,
        "sold": 63,
        "short": "A substantial A4 sketchbook for dry media and light washes.",
        "description": "A hardcover sketchbook with 160 gsm paper, a ribbon marker and an expandable back pocket. The pages take pencil, charcoal and light watercolour beautifully.",
        "specs": {
            "Pages": "96, blank",
            "Paper": "160 gsm",
            "Size": "A4",
            "Cover": "Hardcover, rounded corners",
        },
    },
    {
        "name": "Watercolor Paint Set (24)",
        "slug": "watercolor-paint-set",
        "sku": "PN-AR-001",
        "category": "art-craft",
        "brand": "Winsor & Newton",
        "price": "26.00",
        "compare": "32.00",
        "cost": "10.50",
        "stock": 31,
        "min": 6,
        "featured": True,
        "sold": 155,
        "short": "Twenty-four artist-grade watercolour pans in a wooden case.",
        "description": "A compact palette of richly pigmented watercolours, from earthy ochres to clear botanical greens. The hinged wooden case doubles as a mixing surface.",
        "specs": {
            "Pans": "24 half pans",
            "Pigment": "Artist-grade",
            "Case": "FSC-certified wood",
            "Extras": "Travel brush included",
        },
    },
    {
        "name": "Artist Brush Set (10)",
        "slug": "artist-brush-set",
        "sku": "PN-AR-002",
        "category": "art-craft",
        "brand": "Princeton",
        "price": "15.00",
        "cost": "5.50",
        "stock": 4,
        "min": 8,
        "sold": 88,
        "short": "Ten synthetic brushes for watercolour and acrylic.",
        "description": "A useful range of rounds, flats and detail brushes with seamless ferrules and comfortable birch handles. The synthetic filaments hold their shape wash after wash.",
        "specs": {
            "Brushes": "10",
            "Shapes": "Rounds, flats, filbert, liner",
            "Handle": "Birch",
            "Use": "Watercolour, gouache, acrylic",
        },
    },
    {
        "name": "Washi Tape Collection",
        "slug": "washi-tape-collection",
        "sku": "PN-AR-003",
        "category": "art-craft",
        "brand": "MT",
        "price": "13.50",
        "cost": "4.20",
        "stock": 72,
        "min": 12,
        "sold": 201,
        "short": "Eight rolls of Japanese washi tape in quiet patterns.",
        "description": "A curated set of eight semi-transparent tapes printed with small leaves, grids and hand-drawn lines. Tear by hand and reposition without residue.",
        "specs": {
            "Rolls": "8",
            "Width": "15 mm",
            "Length": "7 m per roll",
            "Material": "Japanese washi paper",
        },
    },
    {
        "name": "Polymer Clay Starter Kit",
        "slug": "polymer-clay-kit",
        "sku": "PN-AR-004",
        "category": "art-craft",
        "brand": "Sculpey",
        "price": "21.00",
        "cost": "8.00",
        "stock": 18,
        "min": 5,
        "sold": 41,
        "short": "Everything needed to begin making small clay objects.",
        "description": "Twelve oven-bake clay blocks, three sculpting tools, a roller and a project booklet. The clay stays workable until baked and takes acrylic paint beautifully.",
        "specs": {
            "Clay": "12 colours, 25 g each",
            "Tools": "3 sculpting tools, roller",
            "Guide": "16-page project booklet",
        },
    },
    {
        "name": "Brass Desk Organizer",
        "slug": "brass-desk-organizer",
        "sku": "PN-OF-001",
        "category": "office-supplies",
        "brand": "House of Brass",
        "price": "34.00",
        "compare": "40.00",
        "cost": "14.00",
        "stock": 12,
        "min": 5,
        "sold": 52,
        "short": "A solid brass caddy for pens, clips and small tools.",
        "description": "Three weighted compartments keep everyday tools upright and within reach. The unlacquered brass develops a warm patina over time.",
        "specs": {
            "Material": "Solid brass",
            "Compartments": "3",
            "Dimensions": "16 × 8 × 10 cm",
            "Care": "Wipe with a soft dry cloth",
        },
    },
    {
        "name": "Acrylic File Sorter",
        "slug": "acrylic-file-sorter",
        "sku": "PN-OF-002",
        "category": "office-supplies",
        "brand": "PaperNest Studio",
        "price": "23.50",
        "cost": "9.00",
        "stock": 25,
        "min": 6,
        "sold": 37,
        "short": "Five clear slots that bring order to paperwork.",
        "description": "A low-profile acrylic sorter with five angled slots for folders, magazines and notebooks. The clear material keeps the desk feeling light.",
        "specs": {
            "Slots": "5",
            "Material": "Recycled acrylic",
            "Dimensions": "32 × 12 × 16 cm",
        },
    },
    {
        "name": "Soft-Grip Stapler, Sage",
        "slug": "sage-stapler",
        "sku": "PN-OF-003",
        "category": "office-supplies",
        "brand": "Plus",
        "price": "14.00",
        "cost": "5.00",
        "stock": 58,
        "min": 10,
        "sold": 73,
        "short": "A quiet, low-effort stapler with a sage soft-grip handle.",
        "description": "A full-strip stapler that handles up to 25 sheets and opens flat for pinning. The matte sage body and soft-touch handle make everyday admin a little nicer.",
        "specs": {
            "Capacity": "25 sheets",
            "Staples": "No. 10 / 24-6",
            "Material": "Recycled ABS",
            "Colour": "Sage",
        },
    },
    {
        "name": "Binder Clips & Paper Clips Set",
        "slug": "binder-clip-set",
        "sku": "PN-OF-004",
        "category": "office-supplies",
        "brand": "PaperNest Studio",
        "price": "7.50",
        "cost": "2.10",
        "stock": 150,
        "min": 20,
        "sold": 240,
        "short": "A tidy tin of clips in three sizes and two finishes.",
        "description": "Matte black binder clips and brushed brass paper clips in a reusable tin. A small upgrade for filing, clipping and keeping loose pages together.",
        "specs": {
            "Binder clips": "12 (19 mm, 25 mm, 32 mm)",
            "Paper clips": "40 brass",
            "Packaging": "Reusable metal tin",
        },
    },
    {
        "name": "Canvas Pencil Case, Clay",
        "slug": "canvas-pencil-case",
        "sku": "PN-SC-001",
        "category": "school-supplies",
        "brand": "PaperNest Studio",
        "price": "15.50",
        "cost": "5.20",
        "stock": 47,
        "min": 10,
        "sold": 132,
        "short": "A roomy waxed-canvas case with a wide zip opening.",
        "description": "Waxed cotton canvas in a warm clay tone, lined with a contrast stripe and finished with a brass zip. Holds pens, pencils, a ruler and a small notebook.",
        "specs": {
            "Material": "Waxed cotton canvas",
            "Size": "21 × 9 × 6 cm",
            "Closure": "Brass zip",
            "Colour": "Clay",
        },
    },
    {
        "name": "A4 Exercise Books (5-Pack)",
        "slug": "exercise-books-5pack",
        "sku": "PN-SC-002",
        "category": "school-supplies",
        "brand": "Oxford",
        "price": "9.00",
        "cost": "3.00",
        "stock": 100,
        "min": 20,
        "sold": 188,
        "short": "Five ruled A4 books with smooth, fountain-pen-friendly paper.",
        "description": "Reliable 80-page exercise books with a soft cover and 8 mm ruled lines. The bright white paper handles ink without feathering.",
        "specs": {
            "Pack": "5 books",
            "Pages": "80 per book",
            "Ruling": "8 mm ruled",
            "Size": "A4",
        },
    },
    {
        "name": "Kids' Colored Pencils (36)",
        "slug": "kids-colored-pencils",
        "sku": "PN-SC-003",
        "category": "school-supplies",
        "brand": "Faber-Castell",
        "price": "17.00",
        "compare": "20.00",
        "cost": "6.50",
        "stock": 0,
        "min": 10,
        "featured": True,
        "sold": 146,
        "short": "Thirty-six break-resistant colours for young artists.",
        "description": "Soft, blendable cores in a sturdy tin. The triangular barrels are easy for smaller hands to grip, and the colours sharpen without crumbling.",
        "specs": {
            "Colours": "36",
            "Barrel": "Triangular",
            "Core": "Break-resistant",
            "Storage": "Metal tin",
        },
    },
    {
        "name": "Student Geometry Set",
        "slug": "student-geometry-set",
        "sku": "PN-SC-004",
        "category": "school-supplies",
        "brand": "Helix",
        "price": "8.50",
        "cost": "2.80",
        "stock": 9,
        "min": 12,
        "sold": 64,
        "short": "A compact metal set for maths, design and technical drawing.",
        "description": "A self-contained geometry set with a metal compass, 15 cm ruler, protractor, set squares and a mechanical pencil. Everything clicks into a slim tin.",
        "specs": {
            "Includes": "Compass, ruler, protractor, 2 set squares, pencil",
            "Material": "Metal and recycled plastic",
            "Case": "Slim storage tin",
        },
    },
    {
        "name": "Cotton Paper Letter Set",
        "slug": "cotton-letter-set",
        "sku": "PN-PP-001",
        "category": "paper-products",
        "brand": "PaperNest Atelier",
        "price": "18.00",
        "compare": "22.00",
        "cost": "6.80",
        "stock": 34,
        "min": 6,
        "featured": True,
        "sold": 58,
        "short": "Twelve sheets of cotton paper with lined envelopes.",
        "description": "Heavyweight cotton paper with a soft deckle edge, paired with lined envelopes and a sheet of wax seals. For letters worth keeping.",
        "specs": {
            "Sheets": "12, 300 gsm",
            "Envelopes": "12, lined",
            "Size": "A5 writing sheets",
            "Extras": "Wax seal sheet",
        },
    },
    {
        "name": "Kraft Gift Wrap & Tags",
        "slug": "kraft-gift-wrap",
        "sku": "PN-PP-002",
        "category": "paper-products",
        "brand": "PaperNest Studio",
        "price": "12.50",
        "cost": "4.00",
        "stock": 62,
        "min": 10,
        "sold": 44,
        "short": "Recycled kraft wrap with cotton twine and gift tags.",
        "description": "Three sheets of thick recycled kraft paper, ten metres of cotton twine and twelve blank tags. Simple, warm and endlessly reusable.",
        "specs": {
            "Paper": "3 sheets, 90 gsm recycled kraft",
            "Twine": "10 m cotton",
            "Tags": "12 blank kraft tags",
        },
    },
    {
        "name": "Deckle Edge Note Cards (20)",
        "slug": "deckle-note-cards",
        "sku": "PN-PP-003",
        "category": "paper-products",
        "brand": "PaperNest Atelier",
        "price": "14.00",
        "cost": "5.20",
        "stock": 21,
        "min": 8,
        "sold": 36,
        "short": "Twenty textured note cards for small, thoughtful messages.",
        "description": "A boxed set of 20 blank note cards with hand-torn deckle edges and matching envelopes. The paper is thick enough for fountain pen and light watercolour.",
        "specs": {
            "Cards": "20, blank",
            "Paper": "280 gsm cotton blend",
            "Size": "A6",
            "Box": "Keepsake kraft box",
        },
    },
    {
        "name": "Walnut Desk Tray",
        "slug": "walnut-desk-tray",
        "sku": "PN-DA-001",
        "category": "desk-accessories",
        "brand": "Grain & Co.",
        "price": "42.00",
        "cost": "18.00",
        "stock": 10,
        "min": 4,
        "featured": True,
        "sold": 29,
        "short": "A shallow walnut tray for the small things that matter.",
        "description": "Machined from solid walnut with a soft oil finish, this tray catches keys, clips, a watch and a favourite pen. Each piece has its own grain.",
        "specs": {
            "Material": "Solid walnut",
            "Finish": "Natural oil",
            "Dimensions": "24 × 12 × 2.5 cm",
            "Care": "Oil occasionally",
        },
    },
    {
        "name": "Ceramic Pen Pot, Cream",
        "slug": "ceramic-pen-pot",
        "sku": "PN-DA-002",
        "category": "desk-accessories",
        "brand": "Clay Studio",
        "price": "19.00",
        "cost": "7.00",
        "stock": 5,
        "min": 8,
        "sold": 67,
        "short": "A hand-thrown stoneware pot with a speckled cream glaze.",
        "description": "Wheel-thrown in small batches, this weighted pot keeps pens, brushes and rulers upright. The speckled glaze makes every piece slightly different.",
        "specs": {
            "Material": "Stoneware",
            "Glaze": "Speckled cream",
            "Height": "10 cm",
            "Care": "Hand wash",
        },
    },
    {
        "name": "Felt Desk Mat, Moss",
        "slug": "felt-desk-mat",
        "sku": "PN-DA-003",
        "category": "desk-accessories",
        "brand": "PaperNest Studio",
        "price": "36.00",
        "compare": "42.00",
        "cost": "14.00",
        "stock": 15,
        "min": 5,
        "sold": 48,
        "short": "A soft wool-blend mat that defines a calm workspace.",
        "description": "Dense wool-blend felt with a natural rubber base, sized for a laptop, notebook and cup of tea. The surface is soft on wrists and quiet under a keyboard.",
        "specs": {
            "Material": "80% wool, 20% recycled polyester",
            "Base": "Natural rubber",
            "Size": "80 × 40 cm",
            "Care": "Spot clean",
        },
    },
    {
        "name": "Brass Page Clips (Set of 6)",
        "slug": "brass-page-clips",
        "sku": "PN-DA-004",
        "category": "desk-accessories",
        "brand": "House of Brass",
        "price": "8.00",
        "cost": "2.50",
        "stock": 80,
        "min": 12,
        "sold": 112,
        "short": "Six slim brass clips for keeping your place.",
        "description": "A set of six solid brass page clips in a small paper envelope. They grip firmly without creasing and develop a gentle patina with use.",
        "specs": {
            "Material": "Solid brass",
            "Set": "6 clips",
            "Length": "38 mm",
        },
    },
]

CUSTOMERS = [
    ("customer@papernest.com", "Maya Thapa", "Customer@12345", "Kathmandu", "Bagmati", "44600", "Sunrise Lane 12"),
    ("noah@example.com", "Noah Bennett", "Customer@12345", "Pokhara", "Gandaki", "33700", "Lakeside Road 8"),
    ("aisha@example.com", "Aisha Khan", "Customer@12345", "Lalitpur", "Bagmati", "44700", "Patan Court 4"),
]

ORDER_TEMPLATES = [
    (0, "pending", "card", [("linen-journal-sage", 1), ("pastel-highlighters", 2)], 0),
    (1, "confirmed", "cod", [("oakwood-ballpoint-set", 1), ("kraft-pocket-notebooks", 1)], 1),
    (2, "processing", "card", [("watercolor-paint-set", 1), ("artist-brush-set", 1)], 2),
    (4, "shipped", "card", [("forest-fountain-pen", 1), ("cotton-letter-set", 1)], 0),
    (6, "delivered", "card", [("washi-tape-collection", 2), ("dot-grid-notebook", 1)], 1),
    (8, "delivered", "cod", [("felt-desk-mat", 1), ("ceramic-pen-pot", 1)], 2),
    (10, "cancelled", "card", [("brush-marker-set", 1), ("sakura-gel-pens", 1)], 0),
    (13, "delivered", "card", [("linen-journal-sage", 2), ("brass-page-clips", 1)], 2),
    (16, "delivered", "cod", [("exercise-books-5pack", 2), ("pastel-highlighters", 1)], 1),
    (20, "delivered", "card", [("weekly-desk-planner", 1), ("sage-stapler", 1), ("binder-clip-set", 1)], 0),
    (26, "delivered", "card", [("watercolor-paint-set", 1), ("washi-tape-collection", 1)], 2),
    (32, "delivered", "cod", [("canvas-pencil-case", 1), ("graphite-drawing-pencils", 1)], 1),
    (40, "delivered", "card", [("walnut-desk-tray", 1), ("kraft-gift-wrap", 1)], 0),
]

STATUS_FLOW = {
    "pending": ["pending"],
    "confirmed": ["pending", "confirmed"],
    "processing": ["pending", "confirmed", "processing"],
    "shipped": ["pending", "confirmed", "processing", "shipped"],
    "delivered": ["pending", "confirmed", "processing", "shipped", "delivered"],
    "cancelled": ["pending", "cancelled"],
}


def placeholder_image(name: str) -> ContentFile:
    """Create a warm branded placeholder when a seed photo is unavailable."""
    img = Image.new("RGB", (1000, 1000), "#f3ede2")
    draw = ImageDraw.Draw(img)
    draw.rectangle([60, 60, 940, 940], outline="#d8c9b5", width=2)
    draw.ellipse([390, 300, 610, 520], fill="#dfe7da", outline="#2f5d50", width=3)
    draw.ellipse([440, 360, 560, 480], fill="#f8f4ec")
    initials = "".join(part[0] for part in name.split()[:2]).upper()
    try:
        font_big = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 110
        )
        font_small = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 28
        )
    except Exception:
        font_big = ImageFont.load_default()
        font_small = ImageFont.load_default()
    draw.text((500, 650), initials, fill="#2f5d50", font=font_big, anchor="mm")
    draw.text((500, 750), "PAPERNEST", fill="#8b6b4a", font=font_small, anchor="mm")
    buffer = io.BytesIO()
    img.save(buffer, format="JPEG", quality=90)
    return ContentFile(buffer.getvalue(), name=f"{name}.jpg")


def attach_image(instance, filename, alt_text, is_primary=True):
    """Copy a seed asset (or generate a placeholder) onto an image field."""
    if filename:
        path = SEED_ASSETS / filename
        if path.exists():
            with path.open("rb") as handle:
                instance.image.save(path.name, File(handle), save=False)
            instance.save()
            return
    placeholder = placeholder_image(alt_text)
    instance.image.save(placeholder.name, placeholder, save=True)


class Command(BaseCommand):
    help = "Create the PaperNest demo catalog, accounts and order history."

    def add_arguments(self, parser):
        parser.add_argument(
            "--no-orders",
            action="store_true",
            help="Skip demo order creation.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        random.seed(42)
        admin = self._create_admin()
        customers = self._create_customers()
        categories = self._create_categories()
        products = self._create_products(categories)
        self._attach_category_images(categories, products)
        if not options["no_orders"] and not Order.objects.exists():
            self._create_orders(customers, products)
        self._print_summary(admin, customers, products)

    def _create_admin(self):
        email = "admin@papernest.com"
        admin, created = User.objects.get_or_create(
            email=email,
            defaults={
                "full_name": "Aarav Sharma",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "phone": "+977 9800000001",
            },
        )
        if created:
            admin.set_password("Admin@12345")
            admin.save()
            self.stdout.write("Created demo administrator.")
        else:
            admin.role = User.Role.ADMIN
            admin.is_staff = True
            admin.is_superuser = True
            admin.save(update_fields=["role", "is_staff", "is_superuser"])
        return admin

    def _create_customers(self):
        customers = []
        for email, name, password, city, state, postal, line1 in CUSTOMERS:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "full_name": name,
                    "phone": f"+977 98{random.randint(10000000, 99999999)}",
                    "role": User.Role.CUSTOMER,
                },
            )
            if created:
                user.set_password(password)
                user.save()
            Address.objects.get_or_create(
                user=user,
                line1=line1,
                defaults={
                    "label": "Home",
                    "full_name": name,
                    "phone": user.phone,
                    "city": city,
                    "state": state,
                    "postal_code": postal,
                    "country": "Nepal",
                    "is_default": True,
                },
            )
            customers.append(user)
        return customers

    def _create_categories(self):
        categories = {}
        for name, slug, description, order in CATEGORIES:
            category, created = Category.objects.get_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "description": description,
                    "sort_order": order,
                },
            )
            categories[slug] = category
        return categories

    def _create_products(self, categories):
        products = {}
        for row in PRODUCTS:
            category = categories[row["category"]]
            product, created = Product.objects.get_or_create(
                sku=row["sku"],
                defaults={
                    "name": row["name"],
                    "slug": row["slug"],
                    "category": category,
                    "brand": row["brand"],
                    "short_description": row["short"],
                    "description": row["description"],
                    "price": Decimal(row["price"]),
                    "compare_at_price": (
                        Decimal(row["compare"]) if row.get("compare") else None
                    ),
                    "cost_price": Decimal(row["cost"]),
                    "stock_quantity": row["stock"],
                    "min_stock_level": row["min"],
                    "status": Product.Status.ACTIVE,
                    "is_featured": row.get("featured", False),
                    "specifications": row["specs"],
                    "sold_count": row.get("sold", 0),
                },
            )
            products[row["slug"]] = product
            if created:
                self._ensure_product_image(product, row["slug"])
        return products

    def _ensure_product_image(self, product, slug):
        if product.images.exists():
            return
        image = ProductImage(
            product=product,
            alt_text=product.name,
            is_primary=True,
        )
        filename = None
        for extension in (".jpg", ".jpeg", ".png", ".webp"):
            if (SEED_ASSETS / f"{slug}{extension}").exists():
                filename = f"{slug}{extension}"
                break
        attach_image(image, filename, product.name)

    def _attach_category_images(self, categories, products):
        mapping = {
            "writing-instruments": "forest-fountain-pen",
            "notebooks-journals": "linen-journal-sage",
            "art-craft": "watercolor-paint-set",
            "office-supplies": "brass-desk-organizer",
            "school-supplies": "canvas-pencil-case",
            "paper-products": "cotton-letter-set",
            "desk-accessories": "walnut-desk-tray",
        }
        for slug, product_slug in mapping.items():
            category = categories[slug]
            if category.image:
                continue
            product = products[product_slug]
            if not product.images.exists():
                continue
            source = product.images.first().image
            try:
                with source.open("rb") as handle:
                    category.image.save(
                        f"category-{slug}{Path(source.name).suffix}",
                        File(handle),
                        save=True,
                    )
            except Exception:
                pass

    def _create_orders(self, customers, products):
        now = timezone.now()
        for days_ago, status, payment, lines, customer_index in ORDER_TEMPLATES:
            customer = customers[customer_index]
            created_at = now - timedelta(
                days=days_ago, hours=random.randint(0, 8), minutes=random.randint(0, 59)
            )
            order_lines = []
            for slug, quantity in lines:
                product = products[slug]
                if product.stock_quantity < quantity:
                    continue
                order_lines.append((product, quantity))
            if not order_lines:
                continue
            subtotal = sum(
                (product.price * quantity for product, quantity in order_lines),
                Decimal("0.00"),
            )
            shipping = (
                Decimal("0.00")
                if subtotal >= FREE_SHIPPING_THRESHOLD
                else STANDARD_SHIPPING_FEE
            )
            order = Order.objects.create(
                user=customer,
                order_number=self._order_number(created_at),
                email=customer.email,
                phone=customer.phone,
                shipping_name=customer.full_name,
                shipping_line1=customer.addresses.first().line1,
                shipping_city=customer.addresses.first().city,
                shipping_state=customer.addresses.first().state,
                shipping_postal_code=customer.addresses.first().postal_code,
                shipping_country="Nepal",
                status=status,
                payment_method=payment,
                payment_status=(
                    Order.PaymentStatus.PAID
                    if payment == Order.PaymentMethod.CARD
                    else (
                        Order.PaymentStatus.PAID
                        if status == Order.Status.DELIVERED
                        else Order.PaymentStatus.PENDING
                    )
                ),
                subtotal=subtotal,
                shipping_fee=shipping,
                total=subtotal + shipping,
                stock_deducted=True,
                stock_restored=status == Order.Status.CANCELLED,
            )
            Order.objects.filter(pk=order.pk).update(created_at=created_at)
            order.refresh_from_db()

            for product, quantity in order_lines:
                previous = product.stock_quantity
                new_quantity = previous - quantity
                product.stock_quantity = new_quantity
                product.sold_count += quantity
                product.save(
                    update_fields=["stock_quantity", "sold_count", "updated_at"]
                )
                item = OrderItem.objects.create(
                    order=order,
                    product=product,
                    product_name=product.name,
                    sku=product.sku,
                    unit_price=product.price,
                    quantity=quantity,
                    line_total=product.price * quantity,
                )
                ledger = InventoryTransaction.objects.create(
                    product=product,
                    product_name=product.name,
                    sku=product.sku,
                    previous_quantity=previous,
                    adjustment_quantity=-quantity,
                    new_quantity=new_quantity,
                    adjustment_type=InventoryTransaction.Type.STOCK_SOLD,
                    reason=f"Order {order.order_number} placed",
                    order=order,
                )
                InventoryTransaction.objects.filter(pk=ledger.pk).update(
                    created_at=created_at
                )
                if status == Order.Status.CANCELLED:
                    product.stock_quantity = new_quantity + quantity
                    product.sold_count = max(product.sold_count - quantity, 0)
                    product.save(
                        update_fields=["stock_quantity", "sold_count", "updated_at"]
                    )
                    restore = InventoryTransaction.objects.create(
                        product=product,
                        product_name=product.name,
                        sku=product.sku,
                        previous_quantity=new_quantity,
                        adjustment_quantity=quantity,
                        new_quantity=new_quantity + quantity,
                        adjustment_type=InventoryTransaction.Type.RETURNED,
                        reason=f"Stock restored from cancelled order {order.order_number}",
                        performed_by=None,
                        order=order,
                    )
                    InventoryTransaction.objects.filter(pk=restore.pk).update(
                        created_at=created_at + timedelta(days=1)
                    )

            for index, flow_status in enumerate(STATUS_FLOW[status]):
                history = OrderStatusHistory.objects.create(
                    order=order,
                    status=flow_status,
                    note=(
                        "Order placed"
                        if index == 0
                        else f"Status changed to {Order.Status(flow_status).label}"
                    ),
                    changed_by=customer if index == 0 else None,
                )
                OrderStatusHistory.objects.filter(pk=history.pk).update(
                    created_at=created_at + timedelta(hours=index * 8)
                )
            if status == Order.Status.CANCELLED:
                order.payment_status = Order.PaymentStatus.REFUNDED
                order.status_changed_at = created_at + timedelta(days=1)
                order.save(
                    update_fields=["payment_status", "status_changed_at"]
                )

    def _order_number(self, created_at):
        while True:
            number = f"PN-{created_at.strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"
            if not Order.objects.filter(order_number=number).exists():
                return number

    def _print_summary(self, admin, customers, products):
        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("PaperNest demo data is ready."))
        self.stdout.write(f"  Administrator: {admin.email} / Admin@12345")
        self.stdout.write(f"  Customer:      {customers[0].email} / Customer@12345")
        self.stdout.write(f"  Products:      {Product.objects.count()}")
        self.stdout.write(f"  Categories:    {Category.objects.count()}")
        self.stdout.write(f"  Orders:        {Order.objects.count()}")
        self.stdout.write(
            "  Note: change demo passwords before deploying to a public server."
        )
