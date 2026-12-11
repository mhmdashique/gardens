export type PolicyBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "steps"; items: string[] };

export type PolicySection = {
  heading: string;
  /** 3 renders the heading as a sub-heading (h3). Defaults to a section heading (h2). */
  level?: 3;
  blocks: PolicyBlock[];
};

export type Policy = {
  title: string;
  lastUpdated: string;
  sections: PolicySection[];
};

const p = (text: string): PolicyBlock => ({ kind: "paragraph", text });
const ul = (...items: string[]): PolicyBlock => ({ kind: "list", items });
const ol = (...items: string[]): PolicyBlock => ({ kind: "steps", items });
const section = (heading: string, ...blocks: PolicyBlock[]): PolicySection => ({
  heading,
  blocks,
});
const subsection = (heading: string, ...blocks: PolicyBlock[]): PolicySection => ({
  heading,
  level: 3,
  blocks,
});

const SUPPORT_EMAIL = "care@greennest.in";
const SUPPORT_PHONE = "+91 98765 43210";
const WEBSITE = "https://greennest.in";
const BUSINESS_ADDRESS =
  "GreenNest Botanicals, Sarjapur Road, Bengaluru, Karnataka 560035";

export const POLICIES: Record<string, Policy> = {
  "shipping-policy": {
    title: "Shipping Policy",
    lastUpdated: "8 December 2026",
    sections: [
      section(
        "Introduction",
        p(
          "Welcome to GreenNest. We are committed to delivering quality plants, grow bags and gardening products to customers with care."
        ),
        p(
          "This Shipping Policy explains our delivery locations, order processing procedures, shipping charges, estimated delivery timelines and delivery conditions."
        ),
        p(
          "By placing an order on the GreenNest website, you agree to the terms outlined in this policy."
        )
      ),
      section(
        "Delivery Locations – Kerala Only",
        p(
          "GreenNest currently provides delivery services exclusively within Kerala, India."
        ),
        ul(
          "We accept orders only from customers with valid delivery addresses within Kerala.",
          "We do not currently provide delivery services to other Indian states or international destinations.",
          "Orders containing delivery addresses outside Kerala may be rejected or cancelled.",
          "Customers must provide a complete address, including house name or number, street, locality, district, PIN code and contact number."
        ),
        p(
          "Our delivery service may be subject to availability in certain remote locations."
        )
      ),
      section(
        "Order Processing",
        p(
          "Orders are processed after successful order placement and payment confirmation, where applicable."
        ),
        p("Our order processing includes:"),
        ol(
          "Receiving and confirming the customer's order.",
          "Checking product availability.",
          "Preparing and inspecting the plants or gardening products.",
          "Packaging the products appropriately.",
          "Handing the package to the delivery service or arranging delivery."
        ),
        p(
          "Processing times may vary depending on product availability, seasonal demand, weather conditions and order volume."
        )
      ),
      section(
        "Estimated Delivery Time",
        p(
          "Delivery timelines may vary depending on the customer's location and the availability of delivery services."
        ),
        p(
          "The estimated delivery date or timeframe will be communicated during checkout or through order confirmation."
        ),
        p("Please note that delivery estimates are indicative and may change due to:"),
        ul(
          "Heavy rainfall or extreme weather.",
          "Transportation disruptions.",
          "Public holidays.",
          "High order volumes.",
          "Remote delivery locations.",
          "Other circumstances beyond our reasonable control."
        )
      ),
      section(
        "Shipping Charges",
        p(
          "Applicable shipping and delivery charges will be displayed during checkout before the customer confirms the order."
        ),
        p(
          "The final payable amount will include applicable product prices, delivery charges, taxes and other disclosed fees."
        ),
        p(
          "There will be no undisclosed mandatory delivery charges added after order confirmation."
        )
      ),
      section(
        "Live Plant Packaging and Delivery",
        p("Plants require special handling during transportation."),
        p(
          "GreenNest takes reasonable care when preparing and packaging plants for delivery."
        ),
        p(
          "However, minor variations may occur during transportation, including:"
        ),
        ul(
          "Slight movement of soil.",
          "Minor leaf movement or bending.",
          "Small differences in leaf colour or appearance.",
          "Temporary drooping caused by transportation stress."
        ),
        p(
          "These natural variations do not automatically indicate that a plant is defective."
        ),
        p(
          "We recommend unpacking delivered plants carefully and placing them in a suitable environment according to their care requirements."
        )
      ),
      section(
        "Customer Responsibilities",
        p("Customers are responsible for:"),
        ul(
          "Providing accurate delivery information.",
          "Providing an active contact number.",
          "Being available to receive the delivery.",
          "Ensuring someone is available at the delivery address when required.",
          "Checking the package upon delivery."
        ),
        p(
          "GreenNest is not responsible for delays caused by incorrect addresses or the customer's unavailability, subject to applicable law."
        )
      ),
      section(
        "Delivery Confirmation",
        p("Once an order is delivered, its status may be updated to Delivered."),
        p(
          "Customers should inspect their package upon receipt and contact our support team promptly if they notice missing, incorrect or visibly damaged products."
        )
      ),
      section(
        "Failed Delivery",
        p(
          "If delivery cannot be completed because the customer is unavailable or the address is incorrect, our team may contact the customer to arrange another delivery attempt."
        ),
        p(
          "Additional delivery charges, if applicable, will be communicated before they are incurred."
        )
      ),
      section(
        "Shipping Support",
        p(
          "For delivery-related questions, delayed orders or address corrections, contact:"
        ),
        ul(
          `Email: ${SUPPORT_EMAIL}`,
          `Phone: ${SUPPORT_PHONE}`,
          "Support Page: /support"
        ),
        p("Please include your order ID when contacting our support team.")
      ),
    ],
  },

  "return-policy": {
    title: "Return & Refund Policy",
    lastUpdated: "8 December 2026",
    sections: [
      section(
        "Introduction",
        p(
          "GreenNest sells live plants, grow bags and gardening-related products."
        ),
        p(
          "Due to the natural characteristics of plants and the care required during transportation, we maintain a restricted return policy."
        ),
        p(
          "Customers are requested to review product descriptions, images, sizes, specifications and care requirements carefully before purchasing."
        )
      ),
      section(
        "No General Returns",
        p(
          "GreenNest does not offer general returns or exchanges for products purchased through our website."
        ),
        p("Returns are not accepted for reasons such as:"),
        ul(
          "Change of mind after placing an order.",
          "Personal preference.",
          "Selecting an incorrect plant or grow bag size.",
          "Ordering an unsuitable product for the customer's gardening requirements.",
          "Deciding that a plant does not match the customer's preferred appearance when it matches the description.",
          "Minor natural variations in plants.",
          "Failure to follow the recommended plant-care instructions."
        )
      ),
      section(
        "No Change-of-Mind Refunds",
        p(
          "GreenNest does not provide refunds for change-of-mind purchases or personal preference."
        ),
        p(
          "Customers are encouraged to review all product information carefully before completing payment."
        ),
        p(
          "Once an order has been processed, customers cannot request a refund simply because they no longer want the product."
        ),
        p(
          "This restriction does not apply to refunds or other remedies required under applicable consumer protection laws."
        )
      ),
      section(
        "Damaged, Defective or Incorrect Products",
        p(
          "Although we take reasonable care when preparing orders, issues may occasionally occur."
        ),
        p("Customers should contact GreenNest if they receive:"),
        ul(
          "A product that is materially different from the product ordered.",
          "A missing product.",
          "A defective gardening product.",
          "A plant that arrives in a condition indicating significant damage or a serious issue.",
          "A product damaged during transportation."
        ),
        p("Such complaints will be reviewed individually."),
        p(
          "Depending on the circumstances and applicable law, GreenNest may provide an appropriate remedy, including replacement, refund or another legally required resolution."
        )
      ),
      section(
        "Reporting a Product Issue",
        p("To help us investigate a complaint, customers should provide:"),
        ol(
          "Order ID.",
          "Customer name.",
          "Product name.",
          "Clear photographs of the received product.",
          "Photographs of the packaging, where relevant.",
          "A brief explanation of the issue."
        ),
        p(
          "Please report visible delivery or product issues as soon as reasonably possible after receiving the order."
        ),
        p(
          "A request for photographs or prompt reporting is intended to help investigate the issue and does not remove any statutory consumer rights."
        )
      ),
      section(
        "Product Inspection",
        p(
          "Our team may review submitted photographs, order information, packaging details and other relevant evidence."
        ),
        p(
          "We may contact the customer for additional information if necessary."
        ),
        p("A decision will be communicated after reviewing the complaint.")
      ),
      section(
        "Refund Processing",
        p("Where a refund is approved or legally required:"),
        ul(
          "The refund will generally be initiated through the original payment method where possible.",
          "Processing times may depend on the payment gateway, bank or payment service provider.",
          "Customers will be informed when the refund has been initiated.",
          "Any legally applicable refund timelines will be followed."
        )
      ),
      section(
        "Non-Refundable Situations",
        p("Subject to applicable law, refunds are not available for:"),
        ul(
          "Change of mind.",
          "Personal preference.",
          "Incorrect product selection by the customer.",
          "Minor natural variations in live plants.",
          "Damage caused by improper handling after delivery.",
          "Plant deterioration caused by unsuitable watering, lighting, soil or environmental conditions after delivery."
        )
      ),
      section(
        "Contact for Return and Refund Queries",
        p("For product-related complaints or refund enquiries:"),
        ul(
          `Email: ${SUPPORT_EMAIL}`,
          `Phone: ${SUPPORT_PHONE}`,
          "Website: /contact"
        ),
        p("Please include your order ID in every communication.")
      ),
      section(
        "Consumer Rights",
        p(
          "Nothing in this policy is intended to exclude, restrict or override any consumer rights, remedies or protections available under applicable Indian law."
        )
      ),
    ],
  },

  "cancellation-policy": {
    title: "Cancellation Policy",
    lastUpdated: "8 December 2026",
    sections: [
      section(
        "Introduction",
        p(
          "GreenNest understands that customers may occasionally need to cancel an order."
        ),
        p(
          "This policy explains the conditions under which cancellation requests can be submitted and processed."
        )
      ),
      section(
        "Cancellation Before Processing",
        p(
          "Customers may request cancellation before an order enters processing or dispatch."
        ),
        p("To request cancellation:"),
        ol(
          "Contact GreenNest customer support.",
          "Provide the order ID.",
          "Mention the reason for cancellation.",
          "Wait for cancellation confirmation."
        ),
        p("Cancellation requests are subject to order status and confirmation.")
      ),
      section(
        "Orders Under Processing",
        p("Once an order has entered processing, cancellation may not be possible."),
        p(
          "This is particularly relevant for live plants that may already have been selected, prepared, inspected or packaged for dispatch."
        ),
        p(
          "Customers should contact our support team immediately if they wish to request cancellation."
        )
      ),
      section(
        "Orders Already Dispatched",
        p(
          "Orders that have already been dispatched cannot normally be cancelled through the standard cancellation process."
        ),
        p(
          "Customers should contact GreenNest if there is an exceptional issue with the order."
        ),
        p("Applicable consumer rights remain unaffected.")
      ),
      section(
        "Cancellation by GreenNest",
        p("GreenNest reserves the right to cancel an order in situations such as:"),
        ul(
          "Product unavailability.",
          "Incorrect or incomplete delivery information.",
          "Delivery location outside Kerala.",
          "Payment confirmation failure.",
          "Suspected fraudulent transactions.",
          "Operational or logistical difficulties.",
          "Other legitimate circumstances preventing fulfilment."
        ),
        p(
          "If GreenNest cancels an order after receiving payment, any refund required by law or applicable circumstances will be processed accordingly."
        )
      ),
      section(
        "Refunds for Cancelled Orders",
        p("If a cancellation is accepted and a refund is due:"),
        ul(
          "The refund will be initiated through the original payment method wherever possible.",
          "The customer will be informed about the refund status.",
          "The processing time may depend on the bank or payment gateway.",
          "Applicable legal refund requirements will be followed."
        )
      ),
      section(
        "Cancellation Charges",
        p(
          "GreenNest will not impose cancellation charges contrary to applicable e-commerce rules."
        ),
        p(
          "Any permitted cancellation charges or deductions will be clearly disclosed and applied only where legally allowed."
        )
      ),
      section(
        "How to Request Cancellation",
        p("Contact our support team:"),
        ul(`Email: ${SUPPORT_EMAIL}`, `Phone: ${SUPPORT_PHONE}`),
        p("Please provide your order ID and registered phone number.")
      ),
    ],
  },

  "privacy-policy": {
    title: "Privacy Policy",
    lastUpdated: "8 December 2026",
    sections: [
      section(
        "Introduction",
        p(
          "GreenNest respects the privacy of its customers and is committed to protecting personal information collected through our website."
        ),
        p(
          "This Privacy Policy explains what information we collect, why we collect it, how it is used and how it is protected."
        ),
        p(
          "By using our website, customers acknowledge the practices described in this policy, subject to applicable privacy and data protection laws."
        )
      ),
      section(
        "Information We Collect",
        p(
          "We may collect the following information when customers use our website."
        )
      ),
      subsection(
        "Personal Information",
        ul(
          "Full name.",
          "Phone number.",
          "Email address.",
          "Delivery address.",
          "Billing address, where applicable."
        )
      ),
      subsection(
        "Order Information",
        ul(
          "Purchased products.",
          "Order ID.",
          "Quantity and product prices.",
          "Order history.",
          "Delivery status.",
          "Payment status."
        )
      ),
      subsection(
        "Technical Information",
        ul(
          "IP address.",
          "Browser type.",
          "Device information.",
          "Website usage information.",
          "Cookies and similar technologies, where used."
        )
      ),
      section(
        "How We Use Customer Information",
        p(
          "We use customer information for legitimate business purposes, including:"
        ),
        ul(
          "Processing and confirming orders.",
          "Delivering products.",
          "Sending order updates.",
          "Providing customer support.",
          "Managing cancellations and applicable refunds.",
          "Improving our website.",
          "Preventing fraudulent transactions.",
          "Maintaining business and transaction records.",
          "Meeting applicable legal obligations."
        )
      ),
      section(
        "Payment Information",
        p(
          "GreenNest may use third-party payment gateways to process online transactions."
        ),
        p(
          "Payment information is handled according to the payment provider's applicable security and privacy practices."
        ),
        p(
          "We do not intend to store complete card numbers, CVV codes or other sensitive payment credentials on our website servers."
        )
      ),
      section(
        "Sharing of Information",
        p(
          "We may share necessary customer information with trusted service providers when required to operate our business."
        ),
        p("These may include:"),
        ul(
          "Delivery and logistics providers.",
          "Payment gateway providers.",
          "Website hosting providers.",
          "Technical service providers.",
          "Customer support service providers.",
          "Government or regulatory authorities where legally required."
        ),
        p(
          "We do not sell customers' personal information as a business activity."
        )
      ),
      section(
        "Cookies and Website Technologies",
        p("Our website may use cookies and similar technologies to:"),
        ul(
          "Maintain shopping cart functionality.",
          "Remember website preferences.",
          "Improve website performance.",
          "Understand website traffic.",
          "Support security features."
        ),
        p(
          "Customers may manage cookie settings through their browser. Disabling certain cookies may affect some website features."
        )
      ),
      section(
        "Information Security",
        p(
          "GreenNest takes reasonable technical and organizational measures to protect customer information."
        ),
        p(
          "However, no internet transmission or electronic storage method can be guaranteed to be completely secure."
        ),
        p(
          "Customers should avoid sharing passwords, OTPs or payment credentials with anyone claiming to represent GreenNest."
        )
      ),
      section(
        "Data Retention",
        p(
          "Customer information will be retained only for as long as reasonably necessary for the purposes described in this policy, including order management, customer support, accounting and applicable legal requirements."
        ),
        p("Information may be retained longer where required by law.")
      ),
      section(
        "Customer Privacy Rights",
        p("Subject to applicable law, customers may request:"),
        ul(
          "Access to their personal information.",
          "Correction of inaccurate information.",
          "Information about how their data is used.",
          "Deletion of personal information where legally permitted.",
          "Withdrawal of consent where processing relies on consent."
        ),
        p(
          "Certain information may need to be retained to comply with legal obligations."
        )
      ),
      section(
        "Children's Privacy",
        p("Our website is intended for general customers."),
        p(
          "We do not knowingly seek to collect personal information from children in circumstances where parental consent or other legal requirements apply."
        )
      ),
      section(
        "Third-Party Websites",
        p(
          "Our website may contain links to external websites or payment services."
        ),
        p(
          "GreenNest is not responsible for the privacy practices of third-party websites."
        ),
        p(
          "Customers should review their respective privacy policies before using those services."
        )
      ),
      section(
        "Changes to This Policy",
        p("GreenNest may update this Privacy Policy when necessary."),
        p(
          "The updated version will be published on our website with the revised date."
        )
      ),
      section(
        "Privacy Contact",
        p("For privacy-related questions or requests:"),
        ul(`Email: ${SUPPORT_EMAIL}`, `Phone: ${SUPPORT_PHONE}`)
      ),
    ],
  },

  terms: {
    title: "Terms & Conditions",
    lastUpdated: "8 December 2026",
    sections: [
      section(
        "Introduction",
        p("Welcome to GreenNest."),
        p(
          "These Terms and Conditions govern access to and use of the GreenNest website and the purchase of products through our online store."
        ),
        p(
          "By accessing the website or placing an order, customers agree to these terms."
        ),
        p(
          "If customers do not agree with these terms, they should not use the website to place an order."
        )
      ),
      section(
        "Business and Delivery Area",
        p(
          "GreenNest currently operates its online delivery service exclusively within Kerala, India."
        ),
        p("Orders are accepted only for eligible Kerala delivery addresses."),
        p("GreenNest does not currently offer interstate or international delivery.")
      ),
      section(
        "Product Information",
        p(
          "We make reasonable efforts to ensure that product descriptions, images, specifications and prices are accurate."
        ),
        p("However, live plants are natural products and may vary in:"),
        ul(
          "Leaf size.",
          "Leaf shape.",
          "Colour.",
          "Growth pattern.",
          "Height.",
          "Overall appearance."
        ),
        p(
          "The delivered plant may not be visually identical to the displayed product photograph."
        ),
        p(
          "Such reasonable natural variations are not automatically considered product defects."
        )
      ),
      section(
        "Product Availability",
        p("All products are subject to availability."),
        p(
          "GreenNest may update product availability, descriptions, prices and catalogue information when necessary."
        ),
        p(
          "If an ordered product becomes unavailable, the customer will be informed and an appropriate resolution will be offered."
        )
      ),
      section(
        "Pricing and Taxes",
        p("All applicable product prices will be displayed on the website."),
        p(
          "Delivery charges, taxes and other applicable charges will be disclosed before order confirmation."
        ),
        p(
          "GreenNest reserves the right to correct genuine pricing or listing errors, subject to applicable law and customer rights."
        )
      ),
      section(
        "Orders and Confirmation",
        p(
          "An order is considered successfully submitted after the customer completes the checkout process."
        ),
        p(
          "Order confirmation may be provided through the website, email, SMS or other available communication channels."
        ),
        p(
          "GreenNest may review orders for product availability, payment confirmation and delivery eligibility."
        )
      ),
      section(
        "Payment Terms",
        p(
          "Customers must complete payment through the payment methods made available during checkout."
        ),
        p(
          "Payment processing may be handled by authorized third-party payment providers."
        ),
        p(
          "Customers should not share their OTP, PIN or confidential payment credentials with anyone."
        )
      ),
      section(
        "Shipping and Delivery",
        p("Delivery is currently limited to Kerala."),
        p(
          "Delivery estimates depend on location, product availability and logistics conditions."
        ),
        p(
          "GreenNest will make reasonable efforts to deliver orders within the communicated timeframe."
        ),
        p(
          "Customers are responsible for providing correct delivery information."
        )
      ),
      section(
        "Return and Refund Conditions",
        p(
          "GreenNest does not provide general returns, exchanges or change-of-mind refunds."
        ),
        p("Customers should carefully review the product details before purchasing."),
        p(
          "However, nothing in these terms excludes remedies required by applicable consumer protection laws, including remedies relating to defective, deficient, incorrect or misrepresented products."
        )
      ),
      section(
        "Cancellation",
        p("Customers may request cancellation before processing or dispatch."),
        p(
          "Orders already dispatched cannot normally be cancelled through the standard cancellation process."
        ),
        p(
          "Any applicable cancellation and refund requirements will be handled in accordance with law."
        )
      ),
      section(
        "Plant Care Responsibility",
        p(
          "Customers are responsible for providing suitable care after receiving plants."
        ),
        p("This includes:"),
        ul(
          "Appropriate sunlight.",
          "Correct watering.",
          "Suitable growing medium.",
          "Proper drainage.",
          "Appropriate temperature and humidity.",
          "Protection from pests and environmental stress."
        ),
        p(
          "Plant growth and survival depend on environmental conditions and ongoing care."
        ),
        p(
          "GreenNest may provide general plant-care instructions, but these do not guarantee a particular growth result."
        )
      ),
      section(
        "Website Usage",
        p("Customers agree not to:"),
        ul(
          "Use the website for fraudulent purposes.",
          "Provide false personal information.",
          "Attempt unauthorized access.",
          "Disrupt website functionality.",
          "Copy or misuse website content without authorization.",
          "Interfere with the security or operation of the website."
        )
      ),
      section(
        "Intellectual Property",
        p(
          "Website content, brand elements, photographs, logos, graphics and written materials belonging to GreenNest may not be reproduced, distributed or commercially used without appropriate authorization."
        )
      ),
      section(
        "Third-Party Services",
        p(
          "GreenNest may use third-party providers for payment processing, hosting, analytics and delivery."
        ),
        p(
          "The use of such services may be subject to their respective terms and policies."
        )
      ),
      section(
        "Limitation of Liability",
        p(
          "To the extent permitted by applicable law, GreenNest will not be responsible for losses arising from circumstances beyond its reasonable control."
        ),
        p(
          "Nothing in these terms limits liability or remedies that cannot legally be excluded."
        )
      ),
      section(
        "Policy Changes",
        p(
          "GreenNest may update these Terms and Conditions when necessary."
        ),
        p("Updated terms will be published on the website."),
        p(
          "Continued use of the website after updates will be subject to the revised terms, to the extent permitted by law."
        )
      ),
      section(
        "Governing Law",
        p(
          "These Terms and Conditions are governed by the applicable laws of India."
        ),
        p(
          "Consumer disputes and other legal matters will be handled by the competent authorities or forums having jurisdiction under applicable law."
        )
      ),
      section(
        "Contact Information",
        p("For questions regarding these Terms and Conditions:"),
        ul(
          "Business Name: GreenNest",
          `Business Address: ${BUSINESS_ADDRESS}`,
          `Email: ${SUPPORT_EMAIL}`,
          `Phone: ${SUPPORT_PHONE}`,
          `Website: ${WEBSITE}`
        )
      ),
    ],
  },
};

export function getPolicy(slug: string): Policy | undefined {
  return POLICIES[slug];
}
