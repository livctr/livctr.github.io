A few months ago, I was interested in building datasets for understanding human motion through video, especially for hand-heavy tasks. The motion data had to look natural and be physically consistent with the surrounding environment. That meant no interpenetration, no floating objects, etc.

There are three ways to go about this. The first is to set up multiple synchronized cameras around the scene you plan to film, perhaps also with optical markers on the objects you want to track, and then estimate per-frame 3D poses that agree with the videos and with priors like smooth motion and no interpenetration. Datasets like [BONES-SEED](https://bones.studio/datasets/seed), [GigaHands](https://ivl.cs.brown.edu/research/gigahands.html), [SHOW3D](https://show3d-dataset.github.io/), [ARCTIC](https://arctic.is.tue.mpg.de/), and [TACO](https://taco2024.github.io/) take this approach. Unfortunately, resources are a limitation here.

The second is to extract 3D hand-object trajectories from monocular videos, like those on YouTube. Papers like "[Do as I Do](https://do-as-i-do.com/)," [EgoInfinity](https://arxiv.org/abs/2606.17385), [GraG](https://aidilayce.github.io/GraG-page/), and [Open-CHOIR](https://hxwork.github.io/collections/2026_CHOIR/index.html) go down this route. Here are some results:

![D1: power drill, DexYCB](/projects/agentic-hoi/media/D1_dexycb.mp4)

*D1 · power drill, fixed lab camera. Input video and ground truth: [DexYCB](https://dex-ycb.github.io/) (Chao et al., CVPR 2021), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/); trimmed and re-encoded.*

![T1: hammer with two hands, TACO](/projects/agentic-hoi/media/T1_taco.mp4)

*T1 · hammer, two hands. Input video and ground truth: [TACO](https://taco2024.github.io/) (Liu et al., CVPR 2024), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); trimmed and re-encoded.*

![H1: juice carton, HOT3D](/projects/agentic-hoi/media/H1_hot3d.mp4)

*H1 · juice carton, head-mounted camera. Input video: [HOT3D](https://facebookresearch.github.io/hot3d/) (Banerjee et al., CVPR 2025), Meta, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); undistorted, trimmed and re-encoded. This video is shared under CC BY-SA 4.0.*

![P1: TV remote, phone video](/projects/agentic-hoi/media/P1_remote.mp4)

*P1 · TV remote, filmed on my phone. No ground truth; Open-CHOIR failed on this one.*

![P2: folding glasses, phone video](/projects/agentic-hoi/media/P2_glasses.mp4)

*P2 · folding glasses, filmed on my phone. They're hinged, so I expected the methods to struggle. No ground truth; only EgoInfinity and GraG were run.*

The results don't look that great and need post-processing. Rigid objects are generally represented using 6D pose (3 from position and 3 from orientation), while hands are represented using [MANO](https://mano.is.tue.mpg.de/) (Romero et al., SIGGRAPH Asia 2017). The license for MANO is restrictive to research purposes; Meta's [MHR](https://facebookresearch.github.io/MHR) and NVIDIA's [SOMA-X](https://github.com/NVlabs/SOMA-X) provide alternatives.

While 3D human estimation has seen tremendous progress in the past few years ([SAM 3D Body](https://arxiv.org/abs/2602.15989), [WiLoR](https://rolpotamias.github.io/WiLoR/)), 3D hand-object interaction estimation from monocular video is still a challenge. [AgentSTAR](https://agenticstar.github.io/) builds a harness for agentic shape tracking and reconstruction of rigid and articulated objects. The results are strong, but it's expensive: the paper budgets up to 10 hours of frontier-model agent time per optimization loop for 15 keyframes. All of this to say that there is more to explore here.

The third way is to generate human motion directly (here). Past work already does this well (see [Davis Rempe's work](https://scholar.google.com/citations?hl=en&user=BVde3Y0AAAAJ&view_op=list_works&sortby=pubdate), e.g., [Kimodo](https://research.nvidia.com/labs/sil/projects/kimodo/) and [ARDY](https://research.nvidia.com/labs/sil/projects/ardy/)); however, the challenge is object and scene constraints. Work like [MaskedManipulator](https://research.nvidia.com/labs/par/projects/maskedmanipulator/) and [InterPrior](https://sirui-xu.github.io/InterPrior/) has been moving in this direction, but most of their tasks are simple pick-and-place routines. Can we generate scene- and object-aware motion that completes complex bimanual tasks given precise language instructions?

## Claude Opus 5.5 and Fable 5.2 for generating bimanual dexterous motion

To answer this question, we need evaluation. Many generation tasks today are evaluated using rubrics. Rubrics decompose generated output into structured, itemized criteria that can then be individually evaluated and aggregated into a final score. In human motion generation, we care that movement, contact, and manipulation are faithful to the input instructions. We can sort atomic, programmatically checkable rubric items along those three axes:
- **Movement:** the active body and hand parts and their spatial trajectories.
- **Contact:** hand orientation and specific finger placements with a desired object.
- **Manipulation:** object state changes, such as turning a bottle cap or splitting a sandwich.

To operationalize this, I had an LLM create 100 scenarios from activities of daily living, such as drinking water, slicing a tomato, or hanging a coat. Each scenario includes a physics scene in [MuJoCo 4](https://mujoco.org/) with a human body, a text description of the motion, and a 100-point rubric where each item falls into one of the three axes above. A model reads the task text and, at every control step, gets the body and object poses, and every contact in the scene with its force and direction. The model is allowed to act on each step of the simulation. In practice, LLMs write a controller at the outset.

The results below show how Claude Fable 5.2 and Opus 5.5 did. Over many rounds, the agents built a shared library of skills (grasping, pouring, twisting, cloth handling, and cutting by stress-driven fracture) and then solved the tasks one by one with that library, iteratively improving generated trajectories. The rounds took roughly five weeks with little human oversight and many tokens from a Claude Ultra subscription, pushing 77 tasks above an official score of at least 80. More tokens would likely have solved a few more tasks.

![Interactive results: every task's 3D replay and itemised rubric](/projects/hoigenbench/index.html)

The person is simulated with the [SMPL-X](https://smpl-x.is.tue.mpg.de/) body model (Pavlakos et al., CVPR 2019) and drawn with a [SOMA-X](https://github.com/NVlabs/SOMA-X) mesh (NVIDIA, Apache-2.0) and an [Anny](https://github.com/naver/anny) identity (NAVER, CC0).

## Takeaways

- LLMs are a possible route to generating human motion. However, they are expensive, code up unnatural and robot-like movement, and need a lot of trial-and-error to solve a task. The high latency and need for iterative refinement limit their direct application to real-world robotics task, but perhaps they can be used for generating training data.
- Contact feedback is very important. 76 of the 77 tasks scoring >=80 relied on contact feedback, like closing the fingers until they feel the object or tightening the grip when it starts to slip.
- 3D HOI estimation from monocular video is another promising avenue.
- Overall, I started getting the feeling that generating 3D HOI sequences is overkill for gathering data for video understanding, unless one has something very specific in mind. At scale, generating these motions may cost more in compute than simply buying synchronized cameras and recording real people.
